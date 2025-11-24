# Project Status Reporter

Automatically generate weekly email reports for your boss from ClickUp using AI-powered status summaries.

## Features

- **ClickUp Integration**: Connect to your ClickUp environment to fetch project data
- **AI-Powered Summaries**: Use Claude API to generate professional status updates based on your custom prompts
- **Flexible Project Configuration**: Support both direct list IDs and keyword-based searching
- **Email Delivery**: Send formatted HTML reports directly to your boss via Gmail
- **Report History**: Archive and view all past reports
- **Easy Management**: Simple UI to add, edit, and delete projects
- **Deadline Tracking**: Highlight projects with upcoming or past deadlines

## Prerequisites

Before you get started, you'll need:

1. **ClickUp Account**: Access to ClickUp with projects/tasks
2. **Claude API Key**: From [Anthropic Console](https://console.anthropic.com)
3. **Gmail Account**: With 2FA enabled for app password generation
4. **Node.js**: Version 18+ installed

## Quick Start

### 1. Get Your API Keys

#### ClickUp API Key
1. Go to [ClickUp Settings - Integrations](https://app.clickup.com/settings/integrations)
2. Click "API" or search for "API Token"
3. Generate a new API token and copy it (starts with `pk_`)

#### Claude API Key
1. Visit [Anthropic Console](https://console.anthropic.com)
2. Go to "API keys" section
3. Create a new API key and copy it (starts with `sk-ant-`)

#### Gmail App Password
1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Enable 2-Step Verification if not already enabled
3. Go to [App passwords](https://myaccount.google.com/apppasswords)
4. Select "Mail" and your device type
5. Generate and copy the app password (16 characters)

### 2. Configure the Application

Update `.env.local` in the project root:

```env
NEXT_PUBLIC_CLICKUP_API_KEY=pk_your_clickup_api_key
NEXT_PUBLIC_CLAUDE_API_KEY=sk-ant-your_claude_api_key
GMAIL_USER=your-email@gmail.com
GMAIL_APP_PASSWORD=your 16 character app password
BOSS_EMAIL=boss@company.com
```

### 3. Run the Application

#### Development Mode
```bash
npm install
npm run dev
```

#### Production Mode
```bash
npm run build
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage Guide

### 1. Configure Settings

1. Click **Settings** from the home page
2. Enter all your API keys and email configuration
3. For ClickUp Team ID: Visit your ClickUp workspace and look at the URL: `https://app.clickup.com/team/[TEAM_ID]/...`
4. Click **Save Settings**

### 2. Add Projects

1. Go to **Manage Projects**
2. Click **+ Add New Project**
3. Configure the project:
   - **Project Name**: Name of your project
   - **Description**: Optional description
   - **ClickUp List ID**: Specific list to track (find in your ClickUp list URL)
   - **Search Keywords**: Alternative to List ID - search for tasks by keywords
   - **Custom Prompt**: Tell Claude how to summarize this project
   - **Deadline**: Optional deadline date
4. Click **Create Project**

#### Custom Prompt Examples

- "Summarize progress on this project, highlight any blockers, and list next steps."
- "Focus on what was completed this week, current status, and risks to timeline."
- "Describe completion percentage, key accomplishments, and any open issues."

### 3. Generate and Send Reports

1. Click **Generate Report** from the home page
2. Wait for the app to fetch ClickUp data and generate summaries
3. Review all project statuses
4. Edit any summaries directly in the report preview
5. Click **Send Report to Boss** to email it

### 4. View Report History

1. Click **View History** to see all past reports
2. Reports are organized by week
3. Click on any project to view the generated content
4. Track which reports have been sent

## Project Configuration Options

### By ClickUp List ID

- Use when you want to track a specific list
- More reliable and faster
- Find the ID: `https://app.clickup.com/t/[LIST_ID]/...`

### By Search Keywords

- Use for broader searches across projects
- Useful when projects are scattered across lists
- Examples: "Q4 Feature", "Mobile App", "Infrastructure"
- Requires Team ID to be configured

## Deployment

### Local/Self-Hosted (Recommended)

The app runs on Node.js with a local SQLite database:

```bash
npm run build
npm start
```

Run on your laptop, home server, or VPS.

### Cloud Deployment

#### Vercel (Free)
```bash
npm install -g vercel
vercel
```

#### Railway
1. Push to GitHub
2. Connect repo to Railway
3. Set environment variables
4. Deploy

#### DigitalOcean/Linode
Create a Node.js app and push code via Git.

**Note**: Cloud deployments with SQLite will lose data on restarts. For production, use a managed database service.

## Project Structure

```
project-status-reporter/
├── src/
│   ├── app/
│   │   ├── page.tsx              # Home page
│   │   ├── projects/             # Project management UI
│   │   ├── reports/              # Report generation UI
│   │   ├── history/              # Report history UI
│   │   ├── settings/             # Settings UI
│   │   └── api/                  # API routes
│   └── lib/
│       ├── db.ts                 # Database setup
│       ├── entities/             # Database models
│       └── services/             # API clients (ClickUp, Claude, Email)
├── database.sqlite               # Local database (created on first run)
└── .env.local                    # Environment variables
```

## Troubleshooting

### "Missing API keys" Error
- Verify all keys are set in Settings
- Check for extra spaces in keys
- Restart the app after saving

### ClickUp Tasks Not Loading
- Verify ClickUp API key is valid
- Ensure List ID exists and you have access
- Check Team ID for keyword searches

### Email Not Sending
- Verify Gmail App Password (not regular password)
- Confirm 2FA is enabled on Gmail
- Check boss email address is correct
- Gmail may block less secure apps - use App Password

### Build Errors
- Delete `node_modules` and `.next` folders
- Run `npm install` again
- Run `npm run build`

## Features Explained

### AI-Powered Summaries

Each project has a custom prompt that Claude uses to generate summaries. The prompt is combined with the task data from ClickUp to create professional, contextual status updates.

### Deadline Tracking

Set optional deadlines when creating projects. Deadlines appear highlighted in reports in red if they're coming up or past due.

### Report Preview & Editing

Before sending, you can review and edit all status updates. This allows you to add context, fix formatting, or adjust the tone.

### Email Format

Reports are sent as professionally formatted HTML emails with:
- Week date range
- All project statuses
- Deadline indicators
- Clean, executive-friendly layout

## Security

1. **API Keys**: Never commit `.env.local` to version control
2. **Gmail**: Always use an App Password, never your main password
3. **Database**: Keep `database.sqlite` secure
4. **Email Content**: Projects details are in the email - ensure recipient is correct

## Tips for Best Results

1. **Be Specific with Prompts**: The better your prompt, the better the summary
2. **Use List IDs When Possible**: More reliable than keyword searches
3. **Set Realistic Deadlines**: Helps track what matters to your boss
4. **Review Before Sending**: Always check reports for accuracy
5. **Keep Task Descriptions Updated**: Better input = better output

## Support

For issues or questions:
1. Check the browser console (F12) for error messages
2. Review the terminal logs for backend errors
3. Verify all API keys and settings are correct
4. Try generating a new report

## License

Built with Next.js, TypeORM, and Anthropic Claude API.
