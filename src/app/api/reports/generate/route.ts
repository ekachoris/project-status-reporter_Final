import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import { Project } from '@/lib/entities/Project';
import { Report } from '@/lib/entities/Report';
import { Settings } from '@/lib/entities/Settings';
import { ClickUpClient } from '@/lib/services/clickup';
import { ClaudeClient } from '@/lib/services/claude';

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

    if (!clickupApiKey || !claudeApiKey) {
      return NextResponse.json(
        { error: 'Missing API keys in settings' },
        { status: 400 }
      );
    }

    const clickupClient = new ClickUpClient(clickupApiKey);
    const claudeClient = new ClaudeClient(claudeApiKey);

    // Get all active projects
    const projects = await projectRepository.find({
      where: { active: true },
    });

    const reportData: Array<{ name: string; status: string; deadline?: string }> = [];
    const reportDetails: Array<{ projectId: string; content: string; clickupData: string }> = [];

    // Process each project
    for (const project of projects) {
      try {
        let tasksData = '';

        // Get tasks from ClickUp
        if (project.clickupListId) {
          const tasks = await clickupClient.getListTasks(project.clickupListId);
          tasksData = clickupClient.formatTasksForReport(tasks);
        } else if (project.searchKeywords && teamId) {
          const tasks = await clickupClient.searchTasks(teamId, project.searchKeywords);
          tasksData = clickupClient.formatTasksForReport(tasks);
        } else {
          tasksData = 'No ClickUp configuration for this project.';
        }

        // Generate status update using Claude
        const statusUpdate = await claudeClient.generateStatusUpdate(
          project.name,
          tasksData,
          project.customPrompt
        );

        const deadline = project.deadline
          ? project.deadline.toLocaleDateString()
          : undefined;

        reportData.push({
          name: project.name,
          status: statusUpdate,
          deadline,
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
          deadline: project.deadline?.toLocaleDateString(),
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
