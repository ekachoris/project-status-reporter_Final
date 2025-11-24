'use client';

import { useState } from 'react';
import Link from 'next/link';

interface ReportData {
  name: string;
  status: string;
  deadline?: string;
}

export default function ReportsPage() {
  const [report, setReport] = useState<ReportData[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [weekStart, setWeekStart] = useState<Date | null>(null);
  const [weekEnd, setWeekEnd] = useState<Date | null>(null);
  const [editedReport, setEditedReport] = useState<ReportData[] | null>(null);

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
              <h2 className="text-2xl font-bold">
                Weekly Report - {weekStart.toLocaleDateString()} to {weekEnd.toLocaleDateString()}
              </h2>
              <p className="text-gray-600 mt-2">
                Review and edit the report below before sending to your boss.
              </p>
            </div>

            <div className="divide-y">
              {editedReport.map((item, index) => (
                <div key={index} className="p-6">
                  <h3 className="text-xl font-bold mb-4">{item.name}</h3>

                  {item.deadline && (
                    <div className="mb-4 p-3 bg-yellow-50 border-l-4 border-yellow-400">
                      <p className="text-sm text-yellow-800">
                        <span className="font-bold">Deadline:</span> {item.deadline}
                      </p>
                    </div>
                  )}

                  <textarea
                    value={item.status}
                    onChange={(e) => handleStatusEdit(index, e.target.value)}
                    rows={4}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              ))}
            </div>

            <div className="p-6 bg-gray-50 border-t flex gap-4">
              <button
                onClick={sendReport}
                disabled={sending}
                className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 font-semibold"
              >
                {sending ? 'Sending...' : 'Send Report to Boss'}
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
