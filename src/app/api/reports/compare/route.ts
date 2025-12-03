import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import { Report } from '@/lib/entities/Report';
import { Project } from '@/lib/entities/Project';
import { computeTaskDeltas, TaskSnapshot } from '@/lib/utils/taskDelta';

export async function POST(request: NextRequest) {
  try {
    const { projectId, weekStart1, weekEnd1, weekStart2, weekEnd2 } = await request.json();

    if (!projectId || !weekStart1 || !weekEnd1 || !weekStart2 || !weekEnd2) {
      return NextResponse.json(
        { error: 'Missing required parameters: projectId, weekStart1, weekEnd1, weekStart2, weekEnd2' },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const reportRepository = db.getRepository(Report);
    const projectRepository = db.getRepository(Project);

    // Fetch the project for context
    const project = await projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    // Find reports for both weeks
    const report1 = await reportRepository.findOne({
      where: {
        projectId,
        weekStartDate: new Date(weekStart1),
        weekEndDate: new Date(weekEnd1),
      },
    });

    const report2 = await reportRepository.findOne({
      where: {
        projectId,
        weekStartDate: new Date(weekStart2),
        weekEndDate: new Date(weekEnd2),
      },
    });

    if (!report1 || !report2) {
      return NextResponse.json(
        {
          error: 'One or both reports not found',
          week1Found: !!report1,
          week2Found: !!report2,
        },
        { status: 404 }
      );
    }

    // Parse task data
    let tasks1: TaskSnapshot[] = [];
    let tasks2: TaskSnapshot[] = [];

    try {
      tasks1 = JSON.parse(report1.clickupData);
      tasks2 = JSON.parse(report2.clickupData);
    } catch (e) {
      return NextResponse.json(
        { error: 'Failed to parse task data', details: String(e) },
        { status: 500 }
      );
    }

    // Compute deltas (comparing week1 to week2)
    const { deltas, summary } = computeTaskDeltas(tasks1, tasks2);

    return NextResponse.json({
      success: true,
      projectId,
      projectName: project.name,
      week1: {
        startDate: report1.weekStartDate,
        endDate: report1.weekEndDate,
        generatedAt: report1.createdAt,
      },
      week2: {
        startDate: report2.weekStartDate,
        endDate: report2.weekEndDate,
        generatedAt: report2.createdAt,
      },
      deltas,
      summary,
    });
  } catch (error) {
    console.error('Error comparing reports:', error);
    return NextResponse.json(
      { error: 'Failed to compare reports', details: String(error) },
      { status: 500 }
    );
  }
}
