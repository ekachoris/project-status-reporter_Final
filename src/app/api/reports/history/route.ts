import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import { Report } from '@/lib/entities/Report';
import { Project } from '@/lib/entities/Project';

export async function GET(request: NextRequest) {
  try {
    const db = await getDatabase();
    const reportRepository = db.getRepository(Report);
    const projectRepository = db.getRepository(Project);

    // Get reports sorted by date, most recent first
    const reports = await reportRepository.find({
      order: { createdAt: 'DESC' },
      take: 100,
    });

    // Enrich with project names
    const enrichedReports = [];
    for (const report of reports) {
      const project = await projectRepository.findOne({
        where: { id: report.projectId },
      });

      enrichedReports.push({
        id: report.id,
        projectId: report.projectId,
        projectName: project?.name || 'Unknown',
        generatedContent: report.generatedContent,
        manualEdits: report.manualEdits,
        sent: report.sent,
        sentAt: report.sentAt,
        weekStartDate: report.weekStartDate,
        weekEndDate: report.weekEndDate,
        createdAt: report.createdAt,
      });
    }

    return NextResponse.json(enrichedReports);
  } catch (error) {
    console.error('Error fetching report history:', error);
    return NextResponse.json(
      { error: 'Failed to fetch report history' },
      { status: 500 }
    );
  }
}
