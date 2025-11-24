import axios from 'axios';

const CLICKUP_API_BASE = 'https://api.clickup.com/api/v2';

interface ClickupTask {
  id: string;
  name: string;
  status: {
    status: string;
    color: string;
  };
  due_date: string | null;
  custom_fields: Array<{ id: string; value: string }>;
  description: string | null;
}

interface ClickupList {
  id: string;
  name: string;
  tasks: ClickupTask[];
}

export class ClickUpClient {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  private getHeaders() {
    return {
      'Authorization': this.apiKey,
      'Content-Type': 'application/json',
    };
  }

  async getListTasks(listId: string): Promise<ClickupTask[]> {
    try {
      const response = await axios.get(
        `${CLICKUP_API_BASE}/list/${listId}/task`,
        {
          headers: this.getHeaders(),
          params: {
            include_markdown_description: true,
            include_custom_fields: true,
          },
        }
      );

      return response.data.tasks || [];
    } catch (error) {
      console.error('Error fetching ClickUp list tasks:', error);
      throw new Error('Failed to fetch ClickUp tasks');
    }
  }

  async searchTasks(teamId: string, keywords: string): Promise<ClickupTask[]> {
    try {
      const response = await axios.get(
        `${CLICKUP_API_BASE}/team/${teamId}/task`,
        {
          headers: this.getHeaders(),
          params: {
            query: keywords,
            include_markdown_description: true,
            include_custom_fields: true,
          },
        }
      );

      return response.data.tasks || [];
    } catch (error) {
      console.error('Error searching ClickUp tasks:', error);
      throw new Error('Failed to search ClickUp tasks');
    }
  }

  async getTeams() {
    try {
      const response = await axios.get(
        `${CLICKUP_API_BASE}/team`,
        { headers: this.getHeaders() }
      );

      return response.data.teams || [];
    } catch (error) {
      console.error('Error fetching teams:', error);
      throw new Error('Failed to fetch teams');
    }
  }

  async getTeamLists(teamId: string) {
    try {
      const response = await axios.get(
        `${CLICKUP_API_BASE}/team/${teamId}/list`,
        { headers: this.getHeaders() }
      );

      return response.data.lists || [];
    } catch (error) {
      console.error('Error fetching team lists:', error);
      throw new Error('Failed to fetch lists');
    }
  }

  formatTasksForReport(tasks: ClickupTask[]): string {
    if (tasks.length === 0) {
      return 'No tasks found.';
    }

    const taskSummaries = tasks.map((task) => {
      const dueDate = task.due_date ? new Date(parseInt(task.due_date)).toLocaleDateString() : 'No due date';
      return `- [${task.status.status}] ${task.name} (Due: ${dueDate})`;
    });

    return taskSummaries.join('\n');
  }
}
