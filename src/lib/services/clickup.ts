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
  updated_at: string | null;
  custom_fields: Array<{ id: string; value: string }>;
  description: string | null;
  assignees: Array<{ username: string; email?: string }> | null;
}

interface StructuredTask {
  id: string;
  name: string;
  status: string;
  priority?: string;
  effort?: string;
  folder?: string;
  system?: string;
  department?: string;
  weeklyHighlight: boolean;
  onHoldBlocked: boolean;
  isOverdue: boolean;
  daysOverdue: number;
  daysSinceLastUpdate: number;
  assignedTo: string;
  dueDate?: string;
  parentTaskId?: string;
  isSubtask?: boolean;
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

  async getTasksById(taskIds: string[]): Promise<ClickupTask[]> {
    try {
      const tasks: ClickupTask[] = [];
      for (const taskId of taskIds) {
        console.log(`[ClickUp] Fetching task ${taskId}`);
        const response = await axios.get(
          `${CLICKUP_API_BASE}/task/${taskId}`,
          {
            headers: this.getHeaders(),
            params: {
              include_markdown_description: true,
              include_custom_fields: true,
            },
          }
        );

        const parentTask = response.data;
        console.log(`[ClickUp] Task ${taskId} name: ${parentTask.name}`);
        tasks.push(parentTask);

        // Fetch subtasks using the dedicated subtask endpoint
        try {
          console.log(`[ClickUp] Fetching subtasks for task ${taskId} using subtask endpoint`);
          const subtaskResponse = await axios.get(
            `${CLICKUP_API_BASE}/task/${taskId}/subtask`,
            {
              headers: this.getHeaders(),
              params: {
                include_markdown_description: true,
                include_custom_fields: true,
              },
            }
          );

          const subtasks = subtaskResponse.data.subtasks || [];
          console.log(`[ClickUp] Task ${taskId} has ${subtasks.length} subtasks`);
          if (subtasks.length > 0) {
            console.log(`[ClickUp] Subtask names:`, subtasks.map((s: any) => s.name));
            // Attach subtasks to parent task for compatibility with our formatter
            (parentTask as any).subtasks = subtasks;
          }
        } catch (subtaskError: any) {
          console.warn(`[ClickUp] Could not fetch subtasks for task ${taskId}:`, subtaskError.message);
        }
      }
      return tasks;
    } catch (error) {
      console.error('Error fetching ClickUp tasks by ID:', error);
      throw new Error('Failed to fetch ClickUp tasks by ID');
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

  private getAssigneeNames(task: ClickupTask): string {
    if (!task.assignees || task.assignees.length === 0) {
      return 'Unassigned';
    }

    return task.assignees
      .map((assignee) => assignee.username)
      .join(', ');
  }

  private getCustomFieldValue(task: ClickupTask, fieldName: string): string | null {
    if (!task.custom_fields) return null;
    const field = task.custom_fields.find(
      (f) => f.id.toLowerCase().includes(fieldName.toLowerCase())
    );
    return field?.value || null;
  }

  private enrichTaskWithMetadata(task: ClickupTask, listName?: string, parentTaskId?: string): StructuredTask {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Due date calculations
    const dueDate = task.due_date ? new Date(parseInt(task.due_date)) : null;
    const isOverdue = dueDate ? dueDate < today : false;
    const daysOverdue = isOverdue && dueDate ? Math.floor((today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)) : 0;
    const dueDateFormatted = dueDate ? dueDate.toLocaleDateString() : undefined;

    // Days since last update
    const updatedAt = task.updated_at ? new Date(parseInt(task.updated_at)) : new Date();
    const daysSinceLastUpdate = Math.floor((today.getTime() - updatedAt.getTime()) / (1000 * 60 * 60 * 24));

    // Determine folder from list name
    let folder: string | undefined;
    if (listName) {
      if (listName.toLowerCase().includes('dept') || listName.toLowerCase().includes('digital task')) {
        folder = 'Dept Work';
      } else if (listName.toLowerCase().includes('project')) {
        folder = 'Projects';
      } else if (listName.toLowerCase().includes('parking') || listName.toLowerCase().includes('idea')) {
        folder = 'Parking Lot';
      }
    }

    return {
      id: task.id,
      name: task.name,
      status: task.status.status,
      priority: this.getCustomFieldValue(task, 'priority') || undefined,
      effort: this.getCustomFieldValue(task, 'effort') || undefined,
      folder,
      system: this.getCustomFieldValue(task, 'system') || undefined,
      department: this.getCustomFieldValue(task, 'department') || undefined,
      weeklyHighlight: this.getCustomFieldValue(task, 'weekly highlight') === 'true' || false,
      onHoldBlocked: this.getCustomFieldValue(task, 'hold') === 'true' || false,
      isOverdue,
      daysOverdue,
      daysSinceLastUpdate,
      assignedTo: this.getAssigneeNames(task),
      dueDate: dueDateFormatted,
      ...(parentTaskId && { parentTaskId, isSubtask: true }),
    };
  }

  formatTasksAsJSON(tasks: ClickupTask[], listName?: string): string {
    if (tasks.length === 0) {
      return JSON.stringify([]);
    }

    const structuredTasks: StructuredTask[] = [];

    // Process each task and its subtasks
    for (const task of tasks) {
      // Add parent task
      const parentTask = this.enrichTaskWithMetadata(task, listName);
      structuredTasks.push(parentTask);

      // Add subtasks if they exist
      if ((task as any).subtasks && Array.isArray((task as any).subtasks)) {
        for (const subtask of (task as any).subtasks) {
          const structuredSubtask = this.enrichTaskWithMetadata(subtask, listName, task.id);
          structuredTasks.push(structuredSubtask);
        }
      }
    }

    return JSON.stringify(structuredTasks, null, 2);
  }

  formatTasksForReport(tasks: ClickupTask[]): string {
    if (tasks.length === 0) {
      return 'No tasks found.';
    }

    const taskSummaries: string[] = [];

    tasks.forEach((task) => {
      const dueDate = task.due_date ? new Date(parseInt(task.due_date)).toLocaleDateString() : 'No due date';
      const assignees = this.getAssigneeNames(task);
      taskSummaries.push(`- [${task.status.status}] ${task.name} (Assigned to: ${assignees}, Due: ${dueDate})`);

      // Include subtasks if they exist
      if ((task as any).subtasks && Array.isArray((task as any).subtasks)) {
        (task as any).subtasks.forEach((subtask: ClickupTask) => {
          const subtaskDueDate = subtask.due_date
            ? new Date(parseInt(subtask.due_date)).toLocaleDateString()
            : 'No due date';
          const subtaskAssignees = this.getAssigneeNames(subtask);
          taskSummaries.push(
            `  └─ [${subtask.status.status}] ${subtask.name} (Assigned to: ${subtaskAssignees}, Due: ${subtaskDueDate})`
          );
        });
      }
    });

    return taskSummaries.join('\n');
  }
}
