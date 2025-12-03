import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import { Project } from '@/lib/entities/Project';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await params;
  try {
    const body = await request.json();
    const { name, description, clickupListId, taskIds, searchKeywords, jiraProjectKey, jiraIssueKeys, jiraJQL, customPrompt, customPromptBoss, deadline, includeInBossReport } = body;

    if (!name || !customPrompt) {
      return NextResponse.json(
        { error: 'Name and custom prompt are required' },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const projectRepository = db.getRepository(Project);

    const project = await projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    project.name = name;
    project.description = description;
    project.clickupListId = clickupListId || null;
    project.taskIds = taskIds || null;
    project.jiraProjectKey = jiraProjectKey || null;
    project.jiraIssueKeys = jiraIssueKeys || null;
    project.jiraJQL = jiraJQL || null;
    project.searchKeywords = searchKeywords || '';
    project.customPrompt = customPrompt;
    project.customPromptBoss = customPromptBoss || null;
    project.deadline = deadline ? new Date(deadline) : null;
    project.includeInBossReport = includeInBossReport !== false;

    const updatedProject = await projectRepository.save(project);

    return NextResponse.json(updatedProject);
  } catch (error) {
    console.error('Error updating project:', error);
    return NextResponse.json(
      { error: 'Failed to update project' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: projectId } = await params;
  try {
    const db = await getDatabase();
    const projectRepository = db.getRepository(Project);

    const project = await projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    project.active = false;
    await projectRepository.save(project);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting project:', error);
    return NextResponse.json(
      { error: 'Failed to delete project' },
      { status: 500 }
    );
  }
}
