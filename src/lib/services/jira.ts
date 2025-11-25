import axios from 'axios';

interface JiraIssue {
  key: string;
  fields: {
    summary: string;
    status: {
      name: string;
    };
    assignee: {
      displayName: string;
      emailAddress?: string;
    } | null;
    duedate: string | null;
  };
}

export class JiraClient {
  private baseUrl: string;
  private username: string;
  private apiToken: string;

  constructor(baseUrl: string, username: string, apiToken: string) {
    this.baseUrl = baseUrl.replace(/\/$/, ''); // Remove trailing slash
    this.username = username;
    this.apiToken = apiToken;
  }

  private getAuthHeader() {
    const credentials = Buffer.from(`${this.username}:${this.apiToken}`).toString('base64');
    return {
      'Authorization': `Basic ${credentials}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
  }

  async getIssuesByKey(issueKeys: string[]): Promise<JiraIssue[]> {
    try {
      const issues: JiraIssue[] = [];
      for (const key of issueKeys) {
        const url = `${this.baseUrl}/rest/api/3/issues/${encodeURIComponent(key)}`;
        console.log(`[Jira] Fetching issue from URL: ${url}`);
        console.log(`[Jira] Base URL: ${this.baseUrl}`);
        console.log(`[Jira] Issue key: ${key}`);
        const headers = this.getAuthHeader();
        console.log(`[Jira] Auth header keys: ${Object.keys(headers).join(', ')}`);
        const response = await axios.get(url, {
          headers,
        });
        issues.push(response.data);
      }
      return issues;
    } catch (error: any) {
      console.error('[Jira] Error fetching issues by key');

      if (error.response) {
        console.error('[Jira] Response status:', error.response.status);
        console.error('[Jira] Response status text:', error.response.statusText);
        console.error('[Jira] Request URL:', error.config?.url);

        if (error.response.status === 404) {
          // 404 means issue doesn't exist
          throw new Error(`Jira issue not found. Please verify the issue key exists in your Jira instance.`);
        } else if (error.response.status === 401) {
          throw new Error(`Jira authentication failed. Please check your username and API token.`);
        } else if (error.response.status === 403) {
          throw new Error(`Jira permission denied. Your user may not have access to view this issue.`);
        }

        // Throw a more detailed error
        const errorMsg = error.response.data?.errorMessages?.[0] || error.response.data?.message || `HTTP ${error.response.status}`;
        throw new Error(`Jira API Error: ${errorMsg} (${error.response.status})`);
      } else if (error.request) {
        console.error('[Jira] No response received:', error.message);
        throw new Error('No response from Jira API');
      } else {
        console.error('[Jira] Error:', error.message);
        throw new Error(error.message);
      }
    }
  }

  async searchIssues(jql: string): Promise<JiraIssue[]> {
    try {
      const url = `${this.baseUrl}/rest/api/3/search`;
      console.log(`[Jira] Searching issues with JQL: ${jql}`);
      const response = await axios.get(url, {
        headers: this.getAuthHeader(),
        params: {
          jql,
          maxResults: 50,
        },
      });
      console.log(`[Jira] Search returned ${response.data.issues?.length || 0} issues`);
      return response.data.issues || [];
    } catch (error: any) {
      console.error('[Jira] Error searching issues with JQL:', jql);
      if (error.response) {
        console.error('[Jira] Response status:', error.response.status);
        console.error('[Jira] Response data:', error.response.data);
      }
      throw new Error('Failed to search Jira issues');
    }
  }

  private getAssigneeName(issue: JiraIssue): string {
    if (!issue.fields.assignee) {
      return 'Unassigned';
    }
    return issue.fields.assignee.displayName;
  }

  formatIssuesForReport(issues: JiraIssue[]): string {
    if (issues.length === 0) {
      return 'No issues found.';
    }

    const issueSummaries: string[] = [];

    issues.forEach((issue) => {
      const assignee = this.getAssigneeName(issue);
      const dueDate = issue.fields.duedate
        ? new Date(issue.fields.duedate).toLocaleDateString()
        : 'No due date';
      issueSummaries.push(
        `- [${issue.fields.status.name}] ${issue.key}: ${issue.fields.summary} (Assigned to: ${assignee}, Due: ${dueDate})`
      );
    });

    return issueSummaries.join('\n');
  }
}
