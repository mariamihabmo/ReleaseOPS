import { createRuntime } from '../agent/runtimeFactory.js';

export const DEFAULT_REQUEST = {
  title: 'Checkout latency after release 2.8.1',
  service: 'checkout-api',
  symptom: 'checkout p95 latency and customer escalations',
  customer: 'strategic Canada and West US accounts',
  release: '2.8.1',
  repository: 'contoso/checkout-platform',
  timeframe: 'Last 2 hours',
  goal: 'Identify likely root cause, safe mitigation, validation gates, and customer-ready update.'
};

export async function runReleaseOpsWorkflow(request = DEFAULT_REQUEST, options = {}) {
  const runtime = createRuntime(options);
  return runtime.execute({ ...DEFAULT_REQUEST, ...request });
}
