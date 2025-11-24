import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-gray-50">
      <div className="max-w-4xl mx-auto px-8 py-16">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Project Status Reporter
          </h1>
          <p className="text-xl text-gray-600">
            Automatically generate weekly email reports for your boss from ClickUp
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <Link href="/projects">
            <div className="bg-white rounded-lg shadow-lg p-8 hover:shadow-xl transition cursor-pointer">
              <div className="text-4xl mb-4">📋</div>
              <h2 className="text-2xl font-bold mb-2">Manage Projects</h2>
              <p className="text-gray-600">
                Add, edit, or delete projects. Configure ClickUp integration and custom prompts for each project.
              </p>
              <div className="mt-4 text-blue-500 font-semibold">Get Started →</div>
            </div>
          </Link>

          <Link href="/reports">
            <div className="bg-white rounded-lg shadow-lg p-8 hover:shadow-xl transition cursor-pointer">
              <div className="text-4xl mb-4">📧</div>
              <h2 className="text-2xl font-bold mb-2">Generate Report</h2>
              <p className="text-gray-600">
                Generate a weekly status report from your projects, review it, and send it to your boss.
              </p>
              <div className="mt-4 text-blue-500 font-semibold">Generate →</div>
            </div>
          </Link>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Link href="/history">
            <div className="bg-white rounded-lg shadow-lg p-8 hover:shadow-xl transition cursor-pointer">
              <div className="text-4xl mb-4">📚</div>
              <h2 className="text-2xl font-bold mb-2">View History</h2>
              <p className="text-gray-600">
                Browse past reports and track what has been sent to your boss over time.
              </p>
              <div className="mt-4 text-blue-500 font-semibold">View History →</div>
            </div>
          </Link>

          <Link href="/settings">
            <div className="bg-white rounded-lg shadow-lg p-8 hover:shadow-xl transition cursor-pointer">
              <div className="text-4xl mb-4">⚙️</div>
              <h2 className="text-2xl font-bold mb-2">Settings</h2>
              <p className="text-gray-600">
                Configure API keys for ClickUp, Claude, and Gmail to enable all features.
              </p>
              <div className="mt-4 text-blue-500 font-semibold">Configure →</div>
            </div>
          </Link>
        </div>

        <div className="mt-16 bg-blue-50 rounded-lg p-8 border border-blue-200">
          <h3 className="text-xl font-bold mb-4 text-gray-900">Quick Start</h3>
          <ol className="space-y-3 text-gray-700">
            <li className="flex items-start">
              <span className="font-bold text-blue-500 mr-3">1.</span>
              <span>Go to <Link href="/settings" className="text-blue-500 underline">Settings</Link> and add your API keys</span>
            </li>
            <li className="flex items-start">
              <span className="font-bold text-blue-500 mr-3">2.</span>
              <span>Create projects in <Link href="/projects" className="text-blue-500 underline">Manage Projects</Link> with your ClickUp configuration</span>
            </li>
            <li className="flex items-start">
              <span className="font-bold text-blue-500 mr-3">3.</span>
              <span>Click <Link href="/reports" className="text-blue-500 underline">Generate Report</Link> to create your weekly status report</span>
            </li>
            <li className="flex items-start">
              <span className="font-bold text-blue-500 mr-3">4.</span>
              <span>Review the report and send it to your boss directly from the app</span>
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
