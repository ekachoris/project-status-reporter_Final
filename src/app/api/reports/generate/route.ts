import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import { Project } from '@/lib/entities/Project';
import { Report } from '@/lib/entities/Report';
import { Settings } from '@/lib/entities/Settings';
import { ClickUpClient } from '@/lib/services/clickup';
import { JiraClient } from '@/lib/services/jira';
import { ClaudeClient } from '@/lib/services/claude';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function POST(request: NextRequest) {
  try {
    const db = await getDatabase();
    const projectRepository = db.getRepository(Project);
    const reportRepository = db.getRepository(Report);
    const settingsRepository = db.getRepository(Settings);

    // Get API keys from settings
    const settings = await settingsRepository.find();
    const settingsMap: Record<string, string> = {};
    settings.forEach((s) => {
      settingsMap[s.key] = s.value;
    });

    const clickupApiKey = settingsMap['clickupApiKey'];
    const claudeApiKey = settingsMap['claudeApiKey'];
    const teamId = settingsMap['clickupTeamId'];
    const jiraUrl = settingsMap['jiraUrl'];
    const jiraUsername = settingsMap['jiraUsername'];
    const jiraApiToken = settingsMap['jiraApiToken'];

    if (!claudeApiKey) {
      return NextResponse.json(
        { error: 'Claude API key is required' },
        { status: 400 }
      );
    }

    const clickupClient = clickupApiKey ? new ClickUpClient(clickupApiKey) : null;
    const jiraClient = jiraUrl && jiraUsername && jiraApiToken
      ? new JiraClient(jiraUrl, jiraUsername, jiraApiToken)
      : null;
    const claudeClient = new ClaudeClient(claudeApiKey);

    // Get all active projects
    const projects = await projectRepository.find({
      where: { active: true },
    });

    const reportData: Array<{
      name: string;
      status: string;
      condensedStatus?: string;
      deadline?: string;
      includeInBossReport: boolean;
    }> = [];
    const reportDetails: Array<{ projectId: string; content: string; clickupData: string }> = [];

    const formatDeadline = (deadline: any) => {
      if (!deadline) return undefined;
      if (typeof deadline === 'string') return deadline;
      if (deadline instanceof Date) return deadline.toLocaleDateString();
      return undefined;
    };

    // Process each project
    for (let i = 0; i < projects.length; i++) {
      const project = projects[i];

      // Add a small delay between projects to avoid rate limiting
      if (i > 0) {
        await sleep(500);
      }

      try {
        let tasksData = '';

        // Get tasks - priority: ClickUp Task IDs > Jira Issue Keys > ClickUp List ID > Jira JQL > ClickUp Keywords
        if (project.taskIds) {
          if (!clickupClient) {
            tasksData = 'ClickUp API key not configured.';
          } else {
            const taskIdArray = project.taskIds
              .split(',')
              .map((id) => id.trim())
              .filter((id) => id);
            if (taskIdArray.length > 0) {
              const tasks = await clickupClient.getTasksById(taskIdArray);
              tasksData = clickupClient.formatTasksForReport(tasks);
            } else {
              tasksData = 'No valid task IDs provided.';
            }
          }
        } else if (project.jiraIssueKeys) {
          if (!jiraClient) {
            tasksData = 'Jira configuration not provided in settings.';
          } else {
            const issueKeyArray = project.jiraIssueKeys
              .split(',')
              .map((key) => key.trim())
              .filter((key) => key);
            if (issueKeyArray.length > 0) {
              const issues = await jiraClient.getIssuesByKey(issueKeyArray);
              tasksData = jiraClient.formatIssuesForReport(issues);
            } else {
              tasksData = 'No valid Jira issue keys provided.';
            }
          }
        } else if (project.clickupListId) {
          if (!clickupClient) {
            tasksData = 'ClickUp API key not configured.';
          } else {
            const tasks = await clickupClient.getListTasks(project.clickupListId);
            tasksData = clickupClient.formatTasksForReport(tasks);
          }
        } else if (project.jiraJQL) {
          if (!jiraClient) {
            tasksData = 'Jira configuration not provided in settings.';
          } else {
            const issues = await jiraClient.searchIssues(project.jiraJQL);
            tasksData = jiraClient.formatIssuesForReport(issues);
          }
        } else if (project.searchKeywords) {
          if (!clickupClient) {
            tasksData = 'ClickUp API key not configured.';
          } else if (!teamId) {
            tasksData = 'ClickUp Team ID not configured for keyword search.';
          } else {
            const tasks = await clickupClient.searchTasks(teamId, project.searchKeywords);
            tasksData = clickupClient.formatTasksForReport(tasks);
          }
        } else {
          tasksData = 'No ClickUp or Jira configuration for this project.';
        }

        // Generate detailed status update
        const statusUpdate = await claudeClient.generateStatusUpdate(
          project.name,
          tasksData,
          project.customPrompt
        );

        // Generate condensed summary if needed for boss report
        let condensedStatus: string | undefined;
        if (project.includeInBossReport) {
          condensedStatus = await claudeClient.generateCondensedSummary(
            project.name,
            tasksData,
            project.customPrompt
          );
        }

        const deadline = formatDeadline(project.deadline);

        reportData.push({
          name: project.name,
          status: statusUpdate,
          condensedStatus,
          deadline,
          includeInBossReport: project.includeInBossReport,
        });

        reportDetails.push({
          projectId: project.id,
          content: statusUpdate,
          clickupData: tasksData,
        });
      } catch (error) {
        console.error(`Error processing project ${project.name}:`, error);
        reportData.push({
          name: project.name,
          status: 'Error generating status update.',
          condensedStatus: 'Error generating summary.',
          deadline: formatDeadline(project.deadline),
          includeInBossReport: project.includeInBossReport,
        });
      }
    }

    // Save reports to database
    const now = new Date();
    const weekStartDate = new Date(now);
    weekStartDate.setDate(now.getDate() - now.getDay());

    const weekEndDate = new Date(weekStartDate);
    weekEndDate.setDate(weekStartDate.getDate() + 6);

    for (const detail of reportDetails) {
      const report = reportRepository.create({
        projectId: detail.projectId,
        generatedContent: detail.content,
        manualEdits: null,
        sent: false,
        sentAt: null,
        clickupData: detail.clickupData,
        weekStartDate,
        weekEndDate,
      });

      await reportRepository.save(report);
    }

    return NextResponse.json({
      success: true,
      report: reportData,
      weekStart: weekStartDate,
      weekEnd: weekEndDate,
    });
  } catch (error) {
    console.error('Error generating report:', error);
    return NextResponse.json(
      { error: 'Failed to generate report', details: String(error) },
      { status: 500 }
    );
  }
}
