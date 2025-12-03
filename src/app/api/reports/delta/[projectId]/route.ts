import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import { Report } from '@/lib/entities/Report';
import { Project } from '@/lib/entities/Project';
import { computeTaskDeltas, TaskSnapshot } from '@/lib/utils/taskDelta';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await params;
  try {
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

    // Get the last two reports for this project (most recent first)
    const reports = await reportRepository.find({
      where: { projectId },
      order: { createdAt: 'DESC' },
      take: 2,
    });

    if (reports.length < 2) {
      return NextResponse.json(
        { error: 'Need at least 2 reports to compare', reportsAvailable: reports.length },
        { status: 400 }
      );
    }

    const currentReport = reports[0];
    const previousReport = reports[1];

    // Parse task data from both reports
    let currentTasks: TaskSnapshot[] = [];
    let previousTasks: TaskSnapshot[] = [];

    try {
      currentTasks = JSON.parse(currentReport.clickupData);
      previousTasks = JSON.parse(previousReport.clickupData);
    } catch (e) {
      return NextResponse.json(
        { error: 'Failed to parse task data', details: String(e) },
        { status: 500 }
      );
    }

    // Compute deltas
    const { deltas, summary } = computeTaskDeltas(previousTasks, currentTasks);

    return NextResponse.json({
      success: true,
      projectId,
      projectName: project.name,
      previousWeek: {
        startDate: previousReport.weekStartDate,
        endDate: previousReport.weekEndDate,
        generatedAt: previousReport.createdAt,
      },
      currentWeek: {
        startDate: currentReport.weekStartDate,
        endDate: currentReport.weekEndDate,
        generatedAt: currentReport.createdAt,
      },
      deltas,
      summary,
    });
  } catch (error) {
    console.error('Error computing report delta:', error);
    return NextResponse.json(
      { error: 'Failed to compute delta', details: String(error) },
      { status: 500 }
    );
  }
}
