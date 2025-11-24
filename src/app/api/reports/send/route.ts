import { NextRequest, NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';
import { Report } from '@/lib/entities/Report';
import { Project } from '@/lib/entities/Project';
import { Settings } from '@/lib/entities/Settings';
import { EmailService } from '@/lib/services/email';

interface SendReportRequest {
  reports: Array<{
    projectId: string;
    content: string;
  }>;
  weekStart: string;
  weekEnd: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: SendReportRequest = await request.json();

    const db = await getDatabase();
    const settingsRepository = db.getRepository(Settings);
    const reportRepository = db.getRepository(Report);
    const projectRepository = db.getRepository(Project);

    // Get API keys from settings
    const settings = await settingsRepository.find();
    const settingsMap: Record<string, string> = {};
    settings.forEach((s) => {
      settingsMap[s.key] = s.value;
    });

    const gmailUser = settingsMap['gmailUser'];
    const gmailAppPassword = settingsMap['gmailAppPassword'];
    const bossEmail = settingsMap['bossEmail'];

    if (!gmailUser || !gmailAppPassword || !bossEmail) {
      return NextResponse.json(
        { error: 'Missing email configuration in settings' },
        { status: 400 }
      );
    }

    const emailService = new EmailService(gmailUser, gmailAppPassword);

    // Prepare report data
    const reportData: Array<{ name: string; status: string; deadline?: string }> = [];

    for (const reportItem of body.reports) {
      const project = await projectRepository.findOne({
        where: { id: reportItem.projectId },
      });

      if (project) {
        reportData.push({
          name: project.name,
          status: reportItem.content,
          deadline: project.deadline?.toLocaleDateString(),
        });
      }
    }

    const weekStart = new Date(body.weekStart);
    const weekEnd = new Date(body.weekEnd);

    // Generate HTML
    const html = emailService.generateReportHTML(reportData, weekStart, weekEnd);

    // Send email
    await emailService.sendEmail({
      to: bossEmail,
      subject: `Weekly Project Status Report - ${weekStart.toLocaleDateString()} to ${weekEnd.toLocaleDateString()}`,
      html,
    });

    // Update reports as sent
    for (const reportItem of body.reports) {
      const reports = await reportRepository.find({
        where: { projectId: reportItem.projectId },
      });

      for (const report of reports) {
        report.sent = true;
        report.sentAt = new Date();
        await reportRepository.save(report);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error sending report:', error);
    return NextResponse.json(
      { error: 'Failed to send report', details: String(error) },
      { status: 500 }
    );
  }
}
