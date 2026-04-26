import { readProjectJson } from '../lib/readJson.js';

export async function runValidationPlan({ service = 'checkout', hypothesis = 'shipping-rate-cache-v2 regression' } = {}) {
  const runbooks = await readProjectJson('data/runbooks.json');
  const runbook = runbooks[service] || runbooks.checkout;

  return {
    source: 'local-validation-harness',
    hypothesis,
    checks: [
      {
        name: 'Replay high-cardinality cart fixture',
        command: 'npm run test:checkout -- --grep shipping-rate-cache-v2',
        expected: 'No stale cache lookup above 800ms',
        status: 'ready'
      },
      {
        name: 'Canary latency guard',
        command: 'az monitor metrics list --resource checkout-api --metric p95Latency',
        expected: 'p95 below 1800ms for 20 minutes',
        status: 'ready'
      },
      {
        name: 'Feature flag rollback',
        command: 'set shipping-rate-cache-v2 to 0 percent',
        expected: 'RateTimeoutError below 5 per 10 minutes',
        status: 'ready'
      }
    ],
    rollback: runbook.rollback,
    successMetrics: runbook.successMetrics,
    owners: runbook.owners
  };
}
