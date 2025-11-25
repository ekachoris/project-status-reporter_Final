import axios from 'axios';

const CLAUDE_API_BASE = 'https://api.anthropic.com/v1';
const MAX_RETRIES = 3;
const INITIAL_DELAY_MS = 1000; // 1 second

export class ClaudeClient {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  private getHeaders() {
    return {
      'x-api-key': this.apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    };
  }

  private async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private async callClaudeWithRetry(
    endpoint: string,
    data: any
  ): Promise<any> {
    let lastError: any;

    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const response = await axios.post(endpoint, data, {
          headers: this.getHeaders(),
        });
        return response;
      } catch (error: any) {
        lastError = error;

        // If it's a 429 (rate limited), retry with backoff
        if (error.response?.status === 429) {
          const delayMs = INITIAL_DELAY_MS * Math.pow(2, attempt);
          console.log(
            `[Claude] Rate limited (429). Retrying in ${delayMs}ms (attempt ${attempt + 1}/${MAX_RETRIES})`
          );
          await this.sleep(delayMs);
          continue;
        }

        // For other errors, don't retry
        throw error;
      }
    }

    throw lastError;
  }

  async generateStatusUpdate(
    projectName: string,
    taskData: string,
    customPrompt: string
  ): Promise<string> {
    try {
      const systemPrompt = `You are a professional project status report writer.
Generate a clear, concise status update for the project.
Keep it to 2-3 sentences that summarize progress, blockers, and next steps.
Be professional and suitable for executive communication.`;

      const userPrompt = `Project: ${projectName}

Custom Instructions: ${customPrompt}

Task Data from ClickUp:
${taskData}

Please generate a professional status update based on this information.`;

      const response = await this.callClaudeWithRetry(
        `${CLAUDE_API_BASE}/messages`,
        {
          model: 'claude-sonnet-4-20250514',
          max_tokens: 500,
          system: systemPrompt,
          messages: [
            {
              role: 'user',
              content: userPrompt,
            },
          ],
        }
      );

      const content = response.data.content[0];
      if (content.type === 'text') {
        return content.text;
      }

      throw new Error('Unexpected response format from Claude API');
    } catch (error: any) {
      if (error.response?.status === 429) {
        console.error('Error generating status update: Rate limited (429) after retries');
      } else {
        console.error('Error generating status update:', error.message || error);
      }
      throw error;
    }
  }

  async generateCondensedSummary(
    projectName: string,
    taskData: string,
    customPrompt: string
  ): Promise<string> {
    try {
      const systemPrompt = `You are a professional executive communicator.
Generate a 2-3 sentence executive summary that is suitable for C-level executives.
Include the main accomplishment, current status, and any critical blockers.`;

      const userPrompt = `Project: ${projectName}

Custom Instructions: ${customPrompt}

Task Data from ClickUp:
${taskData}

Please generate a 2-3 sentence executive summary for this project.`;

      const response = await this.callClaudeWithRetry(
        `${CLAUDE_API_BASE}/messages`,
        {
          model: 'claude-sonnet-4-20250514',
          max_tokens: 200,
          system: systemPrompt,
          messages: [
            {
              role: 'user',
              content: userPrompt,
            },
          ],
        }
      );

      const content = response.data.content[0];
      if (content.type === 'text') {
        return content.text;
      }

      throw new Error('Unexpected response format from Claude API');
    } catch (error: any) {
      if (error.response?.status === 429) {
        console.error('Error generating condensed summary: Rate limited (429) after retries');
      } else {
        console.error('Error generating condensed summary:', error.message || error);
      }
      throw error;
    }
  }
}
