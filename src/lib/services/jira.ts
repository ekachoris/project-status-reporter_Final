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
    priority?: {
      name: string;
    } | null;
    updated?: string;
  };
}

interface StructuredJiraIssue {
  id: string;
  name: string;
  status: string;
  priority?: string;
  isOverdue: boolean;
  daysOverdue: number;
  daysSinceLastUpdate: number;
  assignedTo: string;
  dueDate?: string;
}

export class JiraClient {
  private baseUrl: string;
  private username: string;
  private apiToken: string;

  // TODO: If unscoped API tokens stop working with Jira Cloud APIs:
  // 1. Switch to Bearer token authentication
  // 2. Use base URL: https://api.atlassian.com/ex/jira/{cloudId}/rest/api/3/...
  // 3. Get cloudId from: GET https://api.atlassian.com/oauth/token/accessible-resources
  // See: https://developer.atlassian.com/cloud/jira/platform/oauth-2-3lo-apps/#how-to-get-the-cloud-id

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
      // Try to extract issue keys from JQL if it's a simple key IN (...) query
      const keyMatch = jql.match(/(?:key|issuekey)\s+in\s*\(\s*([^)]+)\s*\)/i);
      if (keyMatch) {
        const keysString = keyMatch[1];
        const keys = keysString
          .split(',')
          .map((k) => k.trim())
          .filter((k) => k);
        console.log(`[Jira] Detected issue keys in JQL, using bulk fetch instead: ${keys.join(', ')}`);
        return this.fetchIssuesByKeys(keys);
      }

      // Fall back to JQL search for complex queries
      const url = `${this.baseUrl}/rest/api/3/search/jql`;
      console.log(`[Jira] Searching issues with JQL: ${jql}`);
      const response = await axios.get(url, {
        headers: this.getAuthHeader(),
        params: {
          jql,
          maxResults: 50,
        },
      });
      console.log(`[Jira] Search returned ${response.data.issues?.length || 0} issues`);

      // Debug: Log assignee information
      response.data.issues?.forEach((issue: JiraIssue) => {
        const assignee = issue.fields.assignee;
        if (assignee) {
          console.log(`[Jira] Issue ${issue.key} - Assignee: ${assignee.displayName} (type: ${(assignee as any).type || 'unknown'})`);
        } else {
          console.log(`[Jira] Issue ${issue.key} - Unassigned`);
        }
      });

      return response.data.issues || [];
    } catch (error: any) {
      console.error('[Jira] Error searching issues with JQL:', jql);
      if (error.response) {
        console.error('[Jira] Response status:', error.response.status);
        console.error('[Jira] Response data:', error.response.data);
      }
      throw error;
    }
  }

  async fetchIssuesByKeys(issueKeys: string[]): Promise<JiraIssue[]> {
    try {
      const url = `${this.baseUrl}/rest/api/3/issue/bulkfetch`;
      console.log(`[Jira] Bulk fetching issues: ${issueKeys.join(', ')}`);
      const response = await axios.post(url, {
        issueIdsOrKeys: issueKeys,
      }, {
        headers: this.getAuthHeader(),
      });
      console.log(`[Jira] Bulk fetch returned ${response.data.issues?.length || 0} issues`);

      // Debug: Log assignee information
      response.data.issues?.forEach((issue: JiraIssue) => {
        const assignee = issue.fields.assignee;
        if (assignee) {
          console.log(`[Jira] Issue ${issue.key} - Assignee: ${assignee.displayName} (type: ${(assignee as any).type || 'unknown'})`);
        } else {
          console.log(`[Jira] Issue ${issue.key} - Unassigned`);
        }
      });

      return response.data.issues || [];
    } catch (error: any) {
      console.error('[Jira] Error bulk fetching issues:', issueKeys);
      if (error.response) {
        console.error('[Jira] Response status:', error.response.status);
        console.error('[Jira] Response data:', error.response.data);
      }
      throw error;
    }
  }

  private getAssigneeName(issue: JiraIssue): string {
    if (!issue.fields.assignee) {
      return 'Unassigned';
    }
    return issue.fields.assignee.displayName;
  }

  private enrichIssueWithMetadata(issue: JiraIssue): StructuredJiraIssue {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Due date calculations
    const dueDate = issue.fields.duedate ? new Date(issue.fields.duedate) : null;
    const isOverdue = dueDate ? dueDate < today : false;
    const daysOverdue = isOverdue && dueDate ? Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)) : 0;
    const dueDateFormatted = dueDate ? dueDate.toLocaleDateString() : undefined;

    // Days since last update
    const updatedAt = issue.fields.updated ? new Date(issue.fields.updated) : new Date();
    const daysSinceLastUpdate = Math.floor((today.getTime() - updatedAt.getTime()) / (1000 * 60 * 60 * 24));

    return {
      id: issue.key,
      name: `${issue.key}: ${issue.fields.summary}`,
      status: issue.fields.status.name,
      priority: issue.fields.priority?.name || undefined,
      isOverdue,
      daysOverdue,
      daysSinceLastUpdate,
      assignedTo: this.getAssigneeName(issue),
      dueDate: dueDateFormatted,
    };
  }

  formatIssuesAsJSON(issues: JiraIssue[]): string {
    if (issues.length === 0) {
      return JSON.stringify([]);
    }

    const structuredIssues = issues.map((issue) => this.enrichIssueWithMetadata(issue));
    return JSON.stringify(structuredIssues, null, 2);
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
