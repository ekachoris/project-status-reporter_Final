import axios from 'axios';

const CLAUDE_API_BASE = 'https://api.anthropic.com/v1';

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

      const response = await axios.post(
        `${CLAUDE_API_BASE}/messages`,
        {
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 500,
          system: systemPrompt,
          messages: [
            {
              role: 'user',
              content: userPrompt,
            },
          ],
        },
        { headers: this.getHeaders() }
      );

      const content = response.data.content[0];
      if (content.type === 'text') {
        return content.text;
      }

      throw new Error('Unexpected response format from Claude API');
    } catch (error) {
      console.error('Error generating status update:', error);
      throw new Error('Failed to generate status update');
    }
  }
}
