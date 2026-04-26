import { collectWorkSignals } from '../services/workiq.js';
import { queryAzureSignals } from '../services/azureMonitor.js';
import { inspectGithubContext } from '../services/githubContext.js';
import { runValidationPlan } from '../services/validation.js';

const objectSchema = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });

export function buildReleaseOpsTools() {
  return [
    {
      name: 'collect_work_signals',
      description: 'Collect customer escalations, Teams updates, runbook snippets, and owner context from Work IQ or sample M365 data.',
      schema: objectSchema({
        query: { type: 'string', description: 'Search phrase for customer and collaboration signals.' },
        customer: { type: 'string', description: 'Optional customer or segment name.' }
      }),
      handler: collectWorkSignals
    },
    {
      name: 'query_azure_signals',
      description: 'Query Azure Monitor or the sample Application Insights snapshot for production telemetry.',
      schema: objectSchema({
        service: { type: 'string', description: 'Cloud role or service name.' },
        live: { type: 'boolean', description: 'Use live Azure Monitor when credentials are available.' }
      }),
      handler: queryAzureSignals
    },
    {
      name: 'inspect_github_context',
      description: 'Inspect recent pull requests, CI status, and open performance issues from GitHub or sample data.',
      schema: objectSchema({
        repository: { type: 'string', description: 'GitHub repository in owner/repo format.' }
      }),
      handler: inspectGithubContext
    },
    {
      name: 'run_validation_plan',
      description: 'Prepare validation, rollback, and success criteria for the suspected root cause.',
      schema: objectSchema({
        service: { type: 'string' },
        hypothesis: { type: 'string' }
      }),
      handler: runValidationPlan
    }
  ];
}
