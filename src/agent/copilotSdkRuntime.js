import { SYSTEM_PROMPT, buildRunPrompt } from './prompts.js';

function safePermissionHandler(request) {
  if (request.kind === 'shell') {
    return { kind: 'denied-interactively-by-user', reason: 'ReleaseOps Pilot does not allow shell execution from the embedded agent.' };
  }
  if (request.kind === 'write') {
    return { kind: 'denied-interactively-by-user', reason: 'ReleaseOps Pilot drafts artifacts through registered tools only.' };
  }
  return { kind: 'approved' };
}

function toCopilotTool(tool, defineTool) {
  return defineTool(tool.name, {
    description: tool.description,
    parameters: tool.schema,
    skipPermission: true,
    handler: async (args) => tool.handler(args)
  });
}

function extractJson(text) {
  if (!text) return null;
  const trimmed = text.trim();
  if (trimmed.startsWith('{')) return JSON.parse(trimmed);
  const match = trimmed.match(/```json\s*([\s\S]*?)```/i) || trimmed.match(/({[\s\S]*})/);
  if (!match) return null;
  return JSON.parse(match[1]);
}

export class CopilotSdkRuntime {
  constructor({ tools, model = process.env.COPILOT_MODEL || 'gpt-5' }) {
    this.tools = tools;
    this.model = model;
  }

  async execute(request) {
    let sdk;
    try {
      sdk = await import('@github/copilot-sdk');
    } catch (error) {
      throw new Error('The @github/copilot-sdk package is not installed. Run npm install or use COPILOT_RUNTIME=demo.');
    }

    const { CopilotClient, defineTool } = sdk;
    const client = new CopilotClient({
      gitHubToken: process.env.COPILOT_GITHUB_TOKEN || process.env.GITHUB_TOKEN,
      logLevel: process.env.COPILOT_LOG_LEVEL || 'warn'
    });

    await client.start();
    let session;
    try {
      session = await client.createSession({
        model: this.model,
        reasoningEffort: process.env.COPILOT_REASONING_EFFORT || 'medium',
        onPermissionRequest: safePermissionHandler,
        tools: this.tools.map((tool) => toCopilotTool(tool, defineTool)),
        systemMessage: { content: SYSTEM_PROMPT },
        streaming: false
      });

      const response = await session.sendAndWait({ prompt: buildRunPrompt(request) }, Number(process.env.COPILOT_TIMEOUT_MS || 180000));
      const content = response?.data?.content || '';
      const parsed = extractJson(content);
      if (!parsed) {
        return {
          runId: `sdk-${Date.now().toString(36)}`,
          generatedAt: new Date().toISOString(),
          runtime: 'github-copilot-sdk',
          request,
          executiveSummary: content,
          severity: 'needs-review',
          businessImpact: {},
          signals: {},
          hypotheses: [],
          actionPlan: [],
          validation: {},
          artifacts: { rawResponse: content },
          responsibleAiChecks: [{ check: 'Structured JSON response', status: 'needs-review' }],
          nextBestActions: ['Review the raw Copilot SDK response and rerun if structured output is required.']
        };
      }
      return { ...parsed, runtime: 'github-copilot-sdk' };
    } finally {
      if (session) await session.disconnect();
      await client.stop();
    }
  }
}
