'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface HistoryReport {
  id: string;
  projectId: string;
  projectName: string;
  generatedContent: string;
  manualEdits: string | null;
  sent: boolean;
  sentAt: string | null;
  weekStartDate: string;
  weekEndDate: string;
  createdAt: string;
}

export default function HistoryPage() {
  const [reports, setReports] = useState<HistoryReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedReports, setExpandedReports] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await fetch('/api/reports/history');
      if (response.ok) {
        const data = await response.json();
        setReports(data);
      }
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleExpand = (reportId: string) => {
    setExpandedReports((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(reportId)) {
        newSet.delete(reportId);
      } else {
        newSet.add(reportId);
      }
      return newSet;
    });
  };

  const groupByWeek = () => {
    const grouped: Record<string, HistoryReport[]> = {};

    reports.forEach((report) => {
      const weekStart = new Date(report.weekStartDate).toLocaleDateString();
      const key = weekStart;

      if (!grouped[key]) {
        grouped[key] = [];
      }
      grouped[key].push(report);
    });

    return grouped;
  };

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  const groupedReports = groupByWeek();
  const weeks = Object.keys(groupedReports).sort().reverse();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto p-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Report History</h1>
          <Link
            href="/reports"
            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
          >
            Generate New Report
          </Link>
        </div>

        {weeks.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-500">No reports generated yet.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {weeks.map((week) => {
              const weekReports = groupedReports[week];
              const firstReport = weekReports[0];
              const weekStart = new Date(firstReport.weekStartDate).toLocaleDateString();
              const weekEnd = new Date(firstReport.weekEndDate).toLocaleDateString();

              return (
                <div key={week} className="bg-white rounded-lg shadow">
                  <div className="p-6 border-b">
                    <h2 className="text-xl font-bold">
                      Week of {weekStart} - {weekEnd}
                    </h2>
                    <p className="text-sm text-gray-600 mt-1">
                      {weekReports.length} project{weekReports.length !== 1 ? 's' : ''}
                      {weekReports.some((r) => r.sent) && (
                        <span className="ml-4">
                          <span className="inline-block px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-semibold">
                            Sent
                          </span>
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="divide-y">
                    {weekReports.map((report) => (
                      <div key={report.id} className="p-6">
                        <button
                          onClick={() => toggleExpand(report.id)}
                          className="w-full text-left hover:bg-gray-50 -mx-6 -my-6 px-6 py-6"
                        >
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <h3 className="text-lg font-semibold">{report.projectName}</h3>
                              <p className="text-sm text-gray-600 mt-1">
                                Generated: {new Date(report.createdAt).toLocaleDateString()}{' '}
                                {new Date(report.createdAt).toLocaleTimeString()}
                              </p>
                              {report.sent && report.sentAt && (
                                <p className="text-sm text-green-600 mt-1">
                                  Sent: {new Date(report.sentAt).toLocaleDateString()}{' '}
                                  {new Date(report.sentAt).toLocaleTimeString()}
                                </p>
                              )}
                            </div>
                            <span className="text-gray-400">
                              {expandedReports.has(report.id) ? '▼' : '▶'}
                            </span>
                          </div>
                        </button>

                        {expandedReports.has(report.id) && (
                          <div className="mt-4 pt-4 border-t space-y-3">
                            <div>
                              <h4 className="font-semibold text-sm text-gray-600 mb-2">
                                Generated Content:
                              </h4>
                              <p className="text-gray-700 whitespace-pre-wrap">
                                {report.generatedContent}
                              </p>
                            </div>

                            {report.manualEdits && (
                              <div>
                                <h4 className="font-semibold text-sm text-gray-600 mb-2">
                                  Manual Edits:
                                </h4>
                                <p className="text-gray-700 whitespace-pre-wrap">
                                  {report.manualEdits}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
