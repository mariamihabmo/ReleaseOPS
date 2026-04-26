import test from 'node:test';
import assert from 'node:assert/strict';
import { runReleaseOpsWorkflow, DEFAULT_REQUEST } from '../src/workflows/runWorkflow.js';

test('demo workflow produces a complete incident response package', async () => {
  const run = await runReleaseOpsWorkflow(DEFAULT_REQUEST, { mode: 'demo' });
  assert.match(run.runId, /^rop-/);
  assert.equal(run.severity, 'SEV-2');
  assert.ok(run.executiveSummary.includes('Shipping-rate cache'));
  assert.ok(run.hypotheses.length >= 3);
  assert.ok(run.hypotheses[0].evidence.length >= 4);
  assert.ok(run.actionPlan.some((step) => step.status === 'approval_required'));
  assert.ok(run.validation.checks.length >= 3);
  assert.ok(run.artifacts.githubIssue.title.includes('Checkout latency'));
  assert.ok(run.artifacts.customerUpdate.body.includes('dimensional shipping'));
  assert.ok(run.responsibleAiChecks.every((check) => check.status === 'passed'));
});

test('workflow honors operator request overrides', async () => {
  const run = await runReleaseOpsWorkflow({ customer: 'Northwind', release: '2.8.1' }, { mode: 'demo' });
  assert.equal(run.request.customer, 'Northwind');
  assert.equal(run.request.release, '2.8.1');
});
