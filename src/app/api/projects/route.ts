import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import { Project } from '@/lib/entities/Project';

export async function GET() {
  try {
    const db = await getDatabase();
    const projectRepository = db.getRepository(Project);

    const projects = await projectRepository.find({
      where: { active: true },
      order: { createdAt: 'DESC' },
    });

    return NextResponse.json(projects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    return NextResponse.json(
      { error: 'Failed to fetch projects' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, clickupListId, taskIds, searchKeywords, jiraProjectKey, jiraIssueKeys, jiraJQL, customPrompt, deadline, includeInBossReport } = body;

    if (!name || !customPrompt) {
      return NextResponse.json(
        { error: 'Name and custom prompt are required' },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const projectRepository = db.getRepository(Project);

    const project = projectRepository.create({
      name,
      description: description || null,
      clickupListId: clickupListId || null,
      taskIds: taskIds || null,
      jiraProjectKey: jiraProjectKey || null,
      jiraIssueKeys: jiraIssueKeys || null,
      jiraJQL: jiraJQL || null,
      searchKeywords: searchKeywords || '',
      customPrompt,
      deadline: deadline ? new Date(deadline) : null,
      active: true,
      includeInBossReport: includeInBossReport !== false,
    });

    const savedProject = await projectRepository.save(project);

    return NextResponse.json(savedProject, { status: 201 });
  } catch (error) {
    console.error('Error creating project:', error);
    return NextResponse.json(
      { error: 'Failed to create project' },
      { status: 500 }
    );
  }
}
