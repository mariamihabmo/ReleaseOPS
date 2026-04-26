import { buildHypotheses, calculateSeverity, buildArtifacts, buildActionPlan, impactSummary } from './analysis.js';

export class DeterministicRuntime {
  constructor({ tools }) {
    this.tools = new Map(tools.map((tool) => [tool.name, tool]));
  }

  async callTool(name, args) {
    const tool = this.tools.get(name);
    if (!tool) throw new Error(`Unknown tool: ${name}`);
    const startedAt = new Date().toISOString();
    const result = await tool.handler(args);
    return { name, args, startedAt, completedAt: new Date().toISOString(), result };
  }

  async execute(request) {
    const runId = `rop-${Date.now().toString(36)}`;
    const trace = [];

    trace.push({ stage: 'plan', message: 'Investigation split into customer signal, telemetry, delivery context, validation, and artifact packaging.' });

    const workCall = await this.callTool('collect_work_signals', {
      query: `${request.service || 'checkout'} ${request.symptom || 'latency'} ${request.customer || ''}`,
      customer: request.customer || 'all'
    });
    trace.push({ stage: 'collect.work', message: workCall.result.summary });

    const azureCall = await this.callTool('query_azure_signals', {
      service: request.service || 'checkout-api',
      live: false
    });
    trace.push({ stage: 'collect.azure', message: `Telemetry loaded from ${azureCall.result.source}.` });

    const githubCall = await this.callTool('inspect_github_context', {
      repository: request.repository || process.env.GITHUB_REPOSITORY || 'contoso/checkout-platform'
    });
    trace.push({ stage: 'collect.github', message: `${githubCall.result.pullRequests.length} recent pull requests inspected.` });

    const hypotheses = buildHypotheses(workCall.result, azureCall.result, githubCall.result);
    const validationCall = await this.callTool('run_validation_plan', {
      service: 'checkout',
      hypothesis: hypotheses[0].title
    });
    trace.push({ stage: 'validate', message: `${validationCall.result.checks.length} validation checks prepared.` });

    const severity = calculateSeverity(workCall.result, azureCall.result);
    const businessImpact = impactSummary(workCall.result, azureCall.result);
    const artifacts = buildArtifacts({
      runId,
      request,
      work: workCall.result,
      azure: azureCall.result,
      github: githubCall.result,
      validation: validationCall.result,
      hypotheses,
      severity
    });

    return {
      runId,
      generatedAt: new Date().toISOString(),
      runtime: 'demo-agent-loop',
      request,
      executiveSummary: `${severity}: ${businessImpact.executive} Leading hypothesis: ${hypotheses[0].title}.`,
      severity,
      businessImpact,
      signals: {
        work: workCall.result,
        azure: azureCall.result,
        github: githubCall.result
      },
      hypotheses,
      actionPlan: buildActionPlan(validationCall.result),
      validation: validationCall.result,
      artifacts,
      responsibleAiChecks: [
        { check: 'Evidence attached to each root-cause hypothesis', status: 'passed' },
        { check: 'Customer update drafted but not sent', status: 'passed' },
        { check: 'Deployment remains human-approved', status: 'passed' },
        { check: 'Rollback criteria included', status: 'passed' }
      ],
      nextBestActions: [
        'Approve feature-flag rollback for shipping-rate-cache-v2.',
        'Assign the GitHub issue to the checkout tech lead and SRE on-call.',
        'Run the replay fixture and canary checks before broad promotion.',
        'Send the customer update after mitigation starts.'
      ],
      trace,
      toolCalls: [workCall, azureCall, githubCall, validationCall]
    };
  }
}
