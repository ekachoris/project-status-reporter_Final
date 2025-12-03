import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import { Project } from '@/lib/entities/Project';

export async function GET() {
  try {
    const db = await getDatabase();
    const projectRepository = db.getRepository(Project);

    const projects = await projectRepository.find({
      where: { active: true },
      order: { displayOrder: 'ASC', createdAt: 'DESC' },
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
    const { name, description, clickupListId, taskIds, searchKeywords, jiraProjectKey, jiraIssueKeys, jiraJQL, customPrompt, customPromptBoss, deadline, includeInBossReport } = body;

    if (!name || !customPrompt) {
      return NextResponse.json(
        { error: 'Name and custom prompt are required' },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const projectRepository = db.getRepository(Project);

    // Get the max displayOrder to assign to the new project
    const maxOrderProject = await projectRepository.findOne({
      where: { active: true },
      order: { displayOrder: 'DESC' },
    });
    const nextDisplayOrder = (maxOrderProject?.displayOrder ?? -1) + 1;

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
      customPromptBoss: customPromptBoss || null,
      deadline: deadline ? new Date(deadline) : null,
      active: true,
      includeInBossReport: includeInBossReport !== false,
      displayOrder: nextDisplayOrder,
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

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { projectId, direction } = body;

    if (!projectId || !direction || (direction !== 'up' && direction !== 'down')) {
      return NextResponse.json(
        { error: 'Invalid projectId or direction' },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const projectRepository = db.getRepository(Project);

    const project = await projectRepository.findOne({
      where: { id: projectId, active: true },
    });

    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    if (direction === 'up') {
      // Find the project with the next lowest displayOrder (move up in the list)
      const allProjects = await projectRepository.find({
        where: { active: true },
        order: { displayOrder: 'ASC' },
      });

      const currentIndex = allProjects.findIndex(p => p.id === projectId);
      if (currentIndex > 0) {
        // Swap displayOrder with the project above
        const swapProject = allProjects[currentIndex - 1];
        const tempOrder = project.displayOrder;
        project.displayOrder = swapProject.displayOrder;
        swapProject.displayOrder = tempOrder;

        await projectRepository.save([project, swapProject]);
      }
    } else if (direction === 'down') {
      // Find the project with the next highest displayOrder (move down in the list)
      const allProjects = await projectRepository.find({
        where: { active: true },
        order: { displayOrder: 'ASC' },
      });

      const currentIndex = allProjects.findIndex(p => p.id === projectId);
      if (currentIndex < allProjects.length - 1) {
        // Swap displayOrder with the project below
        const swapProject = allProjects[currentIndex + 1];
        const tempOrder = project.displayOrder;
        project.displayOrder = swapProject.displayOrder;
        swapProject.displayOrder = tempOrder;

        await projectRepository.save([project, swapProject]);
      }
    }

    const updatedProjects = await projectRepository.find({
      where: { active: true },
      order: { displayOrder: 'ASC' },
    });

    return NextResponse.json(updatedProjects);
  } catch (error) {
    console.error('Error reordering projects:', error);
    return NextResponse.json(
      { error: 'Failed to reorder projects' },
      { status: 500 }
    );
  }
}
