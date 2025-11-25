'use client';

import { useState } from 'react';
import Link from 'next/link';

interface ReportData {
  name: string;
  status: string;
  condensedStatus?: string;
  deadline?: string;
  includeInBossReport: boolean;
}

type ViewType = 'manager' | 'boss';

export default function ReportsPage() {
  const [report, setReport] = useState<ReportData[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [weekStart, setWeekStart] = useState<Date | null>(null);
  const [weekEnd, setWeekEnd] = useState<Date | null>(null);
  const [editedReport, setEditedReport] = useState<ReportData[] | null>(null);
  const [viewType, setViewType] = useState<ViewType>('manager');

  const generateReport = async () => {
    setLoading(true);
    setError('');
    setReport(null);

    try {
      const response = await fetch('/api/reports/generate', {
        method: 'POST',
      });

      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to generate report');
        return;
      }

      const data = await response.json();
      setReport(data.report);
      setEditedReport(data.report);
      setWeekStart(new Date(data.weekStart));
      setWeekEnd(new Date(data.weekEnd));
    } catch (error) {
      console.error('Error generating report:', error);
      setError('Error generating report');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusEdit = (index: number, newStatus: string) => {
    if (editedReport) {
      const updated = [...editedReport];
      updated[index].status = newStatus;
      setEditedReport(updated);
    }
  };

  const sendReport = async () => {
    if (!editedReport || !weekStart || !weekEnd) return;

    setSending(true);
    setError('');

    try {
      const reportPayload = editedReport.map((item) => {
        const originalItem = report?.find((r) => r.name === item.name);
        return {
          projectId: originalItem?.name || item.name,
          content: item.status,
        };
      });

      const response = await fetch('/api/reports/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reports: reportPayload,
          weekStart: weekStart.toISOString(),
          weekEnd: weekEnd.toISOString(),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to send report');
        return;
      }

      alert('Report sent successfully!');
      setReport(null);
      setEditedReport(null);
    } catch (error) {
      console.error('Error sending report:', error);
      setError('Error sending report');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto p-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Generate Report</h1>
          <div className="flex gap-4">
            <Link
              href="/projects"
              className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
            >
              Back to Projects
            </Link>
            <Link
              href="/history"
              className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
            >
              View History
            </Link>
          </div>
        </div>

        {!report && (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600 mb-6">
              Click below to generate a weekly status report from your ClickUp projects.
            </p>
            <button
              onClick={generateReport}
              disabled={loading}
              className="px-8 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 text-lg font-semibold"
            >
              {loading ? 'Generating Report...' : 'Generate Weekly Report'}
            </button>
          </div>
        )}

        {error && (
          <div className="bg-red-100 text-red-800 p-4 rounded-lg mb-6">
            <p className="font-semibold">Error</p>
            <p>{error}</p>
          </div>
        )}

        {report && editedReport && weekStart && weekEnd && (
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-2xl font-bold">
                    Weekly Report - {weekStart.toLocaleDateString()} to {weekEnd.toLocaleDateString()}
                  </h2>
                  <p className="text-gray-600 mt-2">
                    {viewType === 'manager'
                      ? 'Full manager view with detailed project updates'
                      : 'Executive summary for your boss'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setViewType('manager')}
                    className={`px-4 py-2 rounded-lg font-medium transition ${
                      viewType === 'manager'
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                    }`}
                  >
                    Manager View
                  </button>
                  <button
                    onClick={() => setViewType('boss')}
                    className={`px-4 py-2 rounded-lg font-medium transition ${
                      viewType === 'boss'
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
                    }`}
                  >
                    Boss Report
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6">
              <div className="space-y-6">
                {(viewType === 'manager' ? editedReport : editedReport.filter((item) => item.includeInBossReport)).map((item, index) => {
                  const lines = (viewType === 'boss' && item.condensedStatus ? item.condensedStatus : item.status)
                    .split('\n')
                    .filter(line => {
                      const trimmed = line.trim();
                      return trimmed !== item.name &&
                             !trimmed.includes('Project Status Update') &&
                             !trimmed.includes('Executive Summary') &&
                             !trimmed.startsWith('#') &&
                             trimmed !== '';
                    })
                    .map(line => line.replace(/\*\*/g, '')); // Remove markdown bold markers

                  return (
                    <div key={index} className="pb-6 border-b last:border-b-0">
                      <div className="flex justify-between items-start mb-4">
                        <h3 className="text-lg font-bold text-gray-900">{item.name}</h3>
                        <Link
                          href="/projects"
                          className="text-sm px-3 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition"
                        >
                          Edit Project
                        </Link>
                      </div>
                      <div className="text-gray-700 space-y-3">
                        {lines.map((line, lineIndex) => {
                          const trimmed = line.trim();
                          const isCapSection = /^[A-Z\s&]+:$/.test(trimmed);

                          return (
                            <div key={lineIndex}>
                              <p className={isCapSection ? 'font-semibold text-gray-900 mt-4 mb-2' : ''}>
                                {line}
                              </p>
                              {isCapSection && <div className="border-b border-gray-300 mb-3"></div>}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                {viewType === 'boss' && editedReport.filter((item) => item.includeInBossReport).length === 0 && (
                  <p className="text-gray-500 text-center py-8">
                    No projects marked for boss report. Switch to Manager View to check project settings.
                  </p>
                )}
              </div>
            </div>

            <div className="p-6 bg-gray-50 border-t flex gap-4">
              <button
                onClick={() => {
                  const reportData = viewType === 'manager'
                    ? editedReport
                    : editedReport.filter((item) => item.includeInBossReport);
                  const reportText = reportData
                    .map((item) => {
                      const text = viewType === 'boss' && item.condensedStatus
                        ? item.condensedStatus
                        : item.status;
                      const cleanedStatus = text
                        .split('\n')
                        .filter(line => {
                          const trimmed = line.trim();
                          return trimmed !== item.name &&
                                 !trimmed.includes('Project Status Update') &&
                                 !trimmed.includes('Executive Summary') &&
                                 trimmed !== '';
                        })
                        .join('\n')
                        .trim();
                      return `**${item.name}**\n${cleanedStatus}`;
                    })
                    .join('\n\n');
                  navigator.clipboard.writeText(reportText);
                  alert(`${viewType === 'manager' ? 'Manager' : 'Boss'} report copied to clipboard!`);
                }}
                className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 font-semibold"
              >
                Copy {viewType === 'manager' ? 'Manager' : 'Boss'} Report
              </button>
              <button
                onClick={() => {
                  setReport(null);
                  setEditedReport(null);
                  setWeekStart(null);
                  setWeekEnd(null);
                }}
                className="px-6 py-2 bg-gray-300 text-gray-800 rounded-lg hover:bg-gray-400"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
