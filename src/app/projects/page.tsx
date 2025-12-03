'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Project {
  id: string;
  name: string;
  description: string;
  clickupListId: string | null;
  taskIds: string | null;
  jiraProjectKey: string | null;
  jiraIssueKeys: string | null;
  jiraJQL: string | null;
  searchKeywords: string;
  customPrompt: string;
  customPromptBoss: string | null;
  deadline: string | null;
  active: boolean;
  includeInBossReport: boolean;
  displayOrder: number;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    clickupListId: '',
    taskIds: '',
    jiraProjectKey: '',
    jiraIssueKeys: '',
    jiraJQL: '',
    searchKeywords: '',
    customPrompt: '',
    customPromptBoss: '',
    deadline: '',
    includeInBossReport: true,
  });

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const response = await fetch('/api/projects');
      if (response.ok) {
        const data = await response.json();
        setProjects(data);
      }
    } catch (error) {
      console.error('Error fetching projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target as HTMLInputElement;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.customPrompt) {
      alert('Name and custom prompt are required');
      return;
    }

    try {
      const url = editingId ? `/api/projects/${editingId}` : '/api/projects';
      const method = editingId ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          deadline: formData.deadline || null,
        }),
      });

      if (response.ok) {
        await fetchProjects();
        resetForm();
      } else {
        alert('Failed to save project');
      }
    } catch (error) {
      console.error('Error saving project:', error);
      alert('Error saving project');
    }
  };

  const handleEdit = (project: Project) => {
    setFormData({
      name: project.name,
      description: project.description,
      clickupListId: project.clickupListId || '',
      taskIds: project.taskIds || '',
      jiraProjectKey: project.jiraProjectKey || '',
      jiraIssueKeys: project.jiraIssueKeys || '',
      jiraJQL: project.jiraJQL || '',
      searchKeywords: project.searchKeywords,
      customPrompt: project.customPrompt,
      customPromptBoss: project.customPromptBoss || '',
      deadline: project.deadline || '',
      includeInBossReport: project.includeInBossReport,
    });
    setEditingId(project.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this project?')) return;

    try {
      const response = await fetch(`/api/projects/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        await fetchProjects();
      } else {
        alert('Failed to delete project');
      }
    } catch (error) {
      console.error('Error deleting project:', error);
      alert('Error deleting project');
    }
  };

  const handleReorder = async (projectId: string, direction: 'up' | 'down') => {
    try {
      const response = await fetch('/api/projects', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, direction }),
      });

      if (response.ok) {
        const updatedProjects = await response.json();
        setProjects(updatedProjects);
      } else {
        alert('Failed to reorder project');
      }
    } catch (error) {
      console.error('Error reordering project:', error);
      alert('Error reordering project');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      clickupListId: '',
      taskIds: '',
      jiraProjectKey: '',
      jiraIssueKeys: '',
      jiraJQL: '',
      searchKeywords: '',
      customPrompt: '',
      customPromptBoss: '',
      deadline: '',
      includeInBossReport: true,
    });
    setEditingId(null);
    setShowForm(false);
  };

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto p-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Projects</h1>
          <div className="flex gap-4">
            <Link
              href="/reports"
              className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
            >
              Generate Report
            </Link>
            <Link
              href="/settings"
              className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
            >
              Settings
            </Link>
          </div>
        </div>

        {!showForm ? (
          <button
            onClick={() => setShowForm(true)}
            className="mb-8 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            + Add New Project
          </button>
        ) : null}

        {showForm && (
          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <h2 className="text-2xl font-bold mb-6">
              {editingId ? 'Edit Project' : 'Add New Project'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Project Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g., Website Redesign"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  name="description"
                  value={formData.description || ''}
                  onChange={handleInputChange}
                  placeholder="Brief description of the project"
                  rows={2}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    ClickUp List ID
                  </label>
                  <input
                    type="text"
                    name="clickupListId"
                    value={formData.clickupListId}
                    onChange={handleInputChange}
                    placeholder="Leave empty if using other options"
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Task IDs (comma-separated)
                  </label>
                  <input
                    type="text"
                    name="taskIds"
                    value={formData.taskIds}
                    onChange={handleInputChange}
                    placeholder="e.g. abc123,def456,ghi789"
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Jira Project Key
                  </label>
                  <input
                    type="text"
                    name="jiraProjectKey"
                    value={formData.jiraProjectKey}
                    onChange={handleInputChange}
                    placeholder="e.g., DEV, BACKEND"
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Optional - Jira project key
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Jira Issue Keys (comma-separated)
                  </label>
                  <input
                    type="text"
                    name="jiraIssueKeys"
                    value={formData.jiraIssueKeys}
                    onChange={handleInputChange}
                    placeholder="e.g., DEV-123,DEV-456"
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Fetch specific issues
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Jira JQL Query
                  </label>
                  <input
                    type="text"
                    name="jiraJQL"
                    value={formData.jiraJQL}
                    onChange={handleInputChange}
                    placeholder="e.g., project=DEV AND status=In Progress"
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    JQL search query
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Search Keywords
                </label>
                <input
                  type="text"
                  name="searchKeywords"
                  value={formData.searchKeywords}
                  onChange={handleInputChange}
                  placeholder="e.g. Q4 planning, marketing refresh (leave empty if using List ID or Task IDs)"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Searches across your entire workspace. Requires Team ID in settings.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Custom Prompt *
                </label>
                <textarea
                  name="customPrompt"
                  value={formData.customPrompt}
                  onChange={handleInputChange}
                  placeholder="e.g., Summarize progress on this project, highlight any blockers, and list next steps. Focus on business impact."
                  rows={4}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Used for detailed manager report
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Custom Prompt (Boss Report)
                </label>
                <textarea
                  name="customPromptBoss"
                  value={formData.customPromptBoss}
                  onChange={handleInputChange}
                  placeholder="e.g., Create a concise executive summary focusing on key outcomes and milestones. Keep it brief."
                  rows={4}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Optional - Leave empty to use the manager report prompt for boss reports
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Deadline (Optional)
                </label>
                <input
                  type="date"
                  name="deadline"
                  value={formData.deadline}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="includeInBossReport"
                  name="includeInBossReport"
                  checked={formData.includeInBossReport}
                  onChange={handleInputChange}
                  className="w-4 h-4 rounded border-gray-300 focus:ring-2 focus:ring-blue-500"
                />
                <label htmlFor="includeInBossReport" className="text-sm font-medium text-gray-700">
                  Include in Boss Report
                </label>
              </div>

              <div className="flex gap-4 mt-6">
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  {editingId ? 'Update Project' : 'Create Project'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2 bg-gray-300 text-gray-800 rounded-lg hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="grid gap-4">
          {projects.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg">
              <p className="text-gray-500">No projects yet. Create one to get started!</p>
            </div>
          ) : (
            projects.map((project, index) => (
              <div key={project.id} className="bg-white rounded-lg shadow p-6">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xl font-bold">{project.name}</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleReorder(project.id, 'up')}
                      disabled={index === 0}
                      className="px-3 py-1 text-sm bg-gray-400 text-white rounded hover:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Move up"
                    >
                      ↑
                    </button>
                    <button
                      onClick={() => handleReorder(project.id, 'down')}
                      disabled={index === projects.length - 1}
                      className="px-3 py-1 text-sm bg-gray-400 text-white rounded hover:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      title="Move down"
                    >
                      ↓
                    </button>
                    <button
                      onClick={() => handleEdit(project)}
                      className="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(project.id)}
                      className="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {project.description && (
                  <p className="text-gray-600 mb-2">{project.description}</p>
                )}

                <div className="text-sm text-gray-500 space-y-1">
                  {project.clickupListId && (
                    <p>
                      <span className="font-medium">ClickUp List ID:</span> {project.clickupListId}
                    </p>
                  )}
                  {project.taskIds && (
                    <p>
                      <span className="font-medium">ClickUp Task IDs:</span> {project.taskIds}
                    </p>
                  )}
                  {project.jiraIssueKeys && (
                    <p>
                      <span className="font-medium">Jira Issue Keys:</span> {project.jiraIssueKeys}
                    </p>
                  )}
                  {project.jiraJQL && (
                    <p>
                      <span className="font-medium">Jira JQL:</span> {project.jiraJQL}
                    </p>
                  )}
                  {project.searchKeywords && (
                    <p>
                      <span className="font-medium">Keywords:</span> {project.searchKeywords}
                    </p>
                  )}
                  {project.deadline && (
                    <p>
                      <span className="font-medium">Deadline:</span>{' '}
                      {new Date(project.deadline).toLocaleDateString()}
                    </p>
                  )}
                </div>

                <details className="mt-4">
                  <summary className="cursor-pointer text-sm text-blue-500 hover:underline">
                    View Prompt
                  </summary>
                  <p className="mt-2 p-3 bg-gray-50 rounded text-sm">{project.customPrompt}</p>
                </details>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
