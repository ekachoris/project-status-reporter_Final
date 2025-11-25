'use client';

import { useState, useEffect } from 'react';

interface Settings {
  clickupApiKey?: string;
  claudeApiKey?: string;
  clickupTeamId?: string;
  jiraUrl?: string;
  jiraUsername?: string;
  jiraApiToken?: string;
  gmailUser?: string;
  gmailAppPassword?: string;
  bossEmail?: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings');
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setSettings((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        setMessage('Settings saved successfully!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Failed to save settings');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      setMessage('Error saving settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto p-8">
        <h1 className="text-3xl font-bold mb-8">Settings</h1>

        <form onSubmit={handleSave} className="bg-white rounded-lg shadow p-6">
          {message && (
            <div
              className={`mb-4 p-4 rounded ${
                message.includes('successfully')
                  ? 'bg-green-100 text-green-800'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              {message}
            </div>
          )}

          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold mb-4">ClickUp Configuration</h2>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ClickUp API Key
                </label>
                <input
                  type="password"
                  name="clickupApiKey"
                  value={settings.clickupApiKey || ''}
                  onChange={handleChange}
                  placeholder="pk_xxx..."
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Get your API key from{' '}
                  <a
                    href="https://app.clickup.com/settings/integrations"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-500 underline"
                  >
                    ClickUp Settings
                  </a>
                </p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  ClickUp Team ID
                </label>
                <input
                  type="text"
                  name="clickupTeamId"
                  value={settings.clickupTeamId || ''}
                  onChange={handleChange}
                  placeholder="1234567"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Required for keyword search. Get from ClickUp URL:{' '}
                  <code className="bg-gray-100 px-1">team/[TEAM_ID]</code>
                </p>
              </div>
            </div>

            <div className="border-t pt-6">
              <h2 className="text-xl font-semibold mb-4">Jira Configuration</h2>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Jira URL
                </label>
                <input
                  type="text"
                  name="jiraUrl"
                  value={settings.jiraUrl || ''}
                  onChange={handleChange}
                  placeholder="https://your-domain.atlassian.net"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Your Jira instance URL (e.g., https://company.atlassian.net)
                </p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Jira Username/Email
                </label>
                <input
                  type="email"
                  name="jiraUsername"
                  value={settings.jiraUsername || ''}
                  onChange={handleChange}
                  placeholder="your-email@company.com"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Your Jira account email address
                </p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Jira API Token
                </label>
                <input
                  type="password"
                  name="jiraApiToken"
                  value={settings.jiraApiToken || ''}
                  onChange={handleChange}
                  placeholder="jira_xxxx..."
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Generate an API token from your{' '}
                  <a
                    href="https://id.atlassian.com/manage-profile/security/api-tokens"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-500 underline"
                  >
                    Atlassian Account Settings
                  </a>
                </p>
              </div>
            </div>

            <div className="border-t pt-6">
              <h2 className="text-xl font-semibold mb-4">Claude API Configuration</h2>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Claude API Key
                </label>
                <input
                  type="password"
                  name="claudeApiKey"
                  value={settings.claudeApiKey || ''}
                  onChange={handleChange}
                  placeholder="sk-ant-..."
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Get your API key from{' '}
                  <a
                    href="https://console.anthropic.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-500 underline"
                  >
                    Anthropic Console
                  </a>
                </p>
              </div>
            </div>

            <div className="border-t pt-6">
              <h2 className="text-xl font-semibold mb-4">Email Configuration</h2>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Gmail Address
                </label>
                <input
                  type="email"
                  name="gmailUser"
                  value={settings.gmailUser || ''}
                  onChange={handleChange}
                  placeholder="your-email@gmail.com"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Gmail App Password
                </label>
                <input
                  type="password"
                  name="gmailAppPassword"
                  value={settings.gmailAppPassword || ''}
                  onChange={handleChange}
                  placeholder="xxxx xxxx xxxx xxxx"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Generate an{' '}
                  <a
                    href="https://myaccount.google.com/apppasswords"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-500 underline"
                  >
                    App Password
                  </a>{' '}
                  from your Google Account (requires 2FA)
                </p>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Boss Email Address
                </label>
                <input
                  type="email"
                  name="bossEmail"
                  value={settings.bossEmail || ''}
                  onChange={handleChange}
                  placeholder="boss@company.com"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>

          <div className="mt-8 flex gap-4">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
            <a
              href="/"
              className="px-6 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
            >
              Back to Projects
            </a>
          </div>
        </form>
      </div>
    </div>
  );
}
