function maxLatency(azure) {
  return Math.max(...azure.applicationInsights.p95LatencyMs.map((point) => point.value));
}

function revenueAtRisk(work) {
  return work.emails.reduce((sum, item) => sum + (item.revenueAtRiskUsd || 0), 0);
}

export function calculateSeverity(work, azure) {
  const p95 = maxLatency(azure);
  const risk = revenueAtRisk(work);
  if (p95 > 5000 || risk > 150000) return 'SEV-2';
  if (p95 > 2500 || risk > 50000) return 'SEV-3';
  return 'SEV-4';
}

export function buildHypotheses(work, azure, github) {
  const pr = github.pullRequests.find((item) => item.number === 4182) || github.pullRequests[0];
  const flag = azure.featureFlags.find((item) => item.name === 'shipping-rate-cache-v2');
  const dependency = azure.applicationInsights.dependencyFailures[0];
  return [
    {
      title: 'Shipping-rate cache v2 regression in checkout path',
      confidence: 0.84,
      businessImpact: 'Strategic customers in Canada and West US are experiencing checkout p95 above 5 seconds, creating cart abandonment risk.',
      evidence: [
        `PR #${pr.number} changed ${pr.files.join(', ')} before the regression window.`,
        `${flag.name} increased from ${flag.from} percent to ${flag.to} percent near the latency spike.`,
        `${dependency.target} dependency p95 is ${dependency.p95Ms}ms with ${dependency.count} failures.`,
        work.teams[0].message
      ],
      recommendedAction: 'Roll the feature flag to 0 percent, patch high-cardinality cache key behavior, then canary in canadaeast.'
    },
    {
      title: 'Shipping rates downstream saturation',
      confidence: 0.46,
      businessImpact: 'Latency concentrates around POST /v2/rates and could reflect downstream rate provider slowness.',
      evidence: [
        'Dependency failures are concentrated in shipping-rates.',
        'No direct customer evidence mentions provider errors.',
        'Redis cache latency also increased, which makes cache behavior the stronger hypothesis.'
      ],
      recommendedAction: 'Keep provider throttling on the watch list, but prioritize cache rollback and validation.'
    },
    {
      title: 'Payment webhook retry change side effect',
      confidence: 0.22,
      businessImpact: 'Webhook delays were reported, but the change has no direct checkout path dependency.',
      evidence: [
        'PR #4184 changed webhook retry jitter only.',
        'Customer reports mention checkout latency before payment callbacks.',
        'Telemetry shows shipping dependency failures leading the spike.'
      ],
      recommendedAction: 'Do not treat payment retry as the primary mitigation unless validation disproves the cache path.'
    }
  ];
}

export function buildArtifacts({ runId, request, work, azure, github, validation, hypotheses, severity }) {
  const primary = hypotheses[0];
  const owners = validation.owners.join(', ');
  const revenue = revenueAtRisk(work).toLocaleString('en-US');
  return {
    githubIssue: {
      title: `[${severity}] Checkout latency regression after ${github.release}`,
      labels: ['checkout', 'performance', 'release-ops', severity.toLowerCase()],
      body: [
        `Run ID: ${runId}`,
        '',
        '## Customer impact',
        `Customer escalations indicate approximately $${revenue} revenue at risk across strategic and growth accounts.`,
        '',
        '## Leading hypothesis',
        primary.title,
        '',
        '## Evidence',
        ...primary.evidence.map((item) => `- ${item}`),
        '',
        '## Mitigation',
        '- Reduce shipping-rate-cache-v2 to 0 percent.',
        '- Patch cache key behavior for high-cardinality carts.',
        '- Canary in canadaeast, then westus2 after success metrics hold.',
        '',
        '## Owners',
        owners
      ].join('\n')
    },
    customerUpdate: {
      subject: 'Checkout latency update',
      body: `We are investigating elevated checkout latency affecting a subset of stores using dimensional shipping. We have isolated the leading cause to the shipping-rate cache path introduced in release ${github.release}. Our next step is a reversible mitigation through the feature flag, followed by a canary patch. We will share another update after the canary meets latency and error-rate thresholds.`
    },
    incidentReport: {
      title: `ReleaseOps Pilot incident report ${runId}`,
      markdown: `# Incident report ${runId}\n\nSeverity: ${severity}\n\nLeading hypothesis: ${primary.title}\n\nRecommended mitigation: ${primary.recommendedAction}\n\nSuccess metrics:\n${validation.successMetrics.map((m) => `- ${m}`).join('\n')}\n`
    },
    canaryChecklist: validation.successMetrics.map((metric) => ({ metric, threshold: metric, status: 'pending' }))
  };
}

export function buildActionPlan(validation) {
  return [
    { step: 1, owner: 'SRE on-call', action: 'Set shipping-rate-cache-v2 to 0 percent in production.', why: 'Fastest reversible mitigation for the leading hypothesis.', status: 'drafted' },
    { step: 2, owner: 'Checkout tech lead', action: 'Patch cache key generation and stale lookup timeout handling.', why: 'Addresses the likely high-cardinality regression.', status: 'drafted' },
    { step: 3, owner: 'SRE on-call', action: 'Run canary in canadaeast with telemetry guardrails.', why: 'Impacted region with clear signal and contained blast radius.', status: 'drafted' },
    { step: 4, owner: 'Support lead', action: 'Send customer update after mitigation starts.', why: 'Customer-facing communication should follow operator approval.', status: 'approval_required' },
    { step: 5, owner: 'Release manager', action: 'Promote to westus2 only after success metrics hold.', why: validation.successMetrics.join('; '), status: 'blocked_on_metrics' }
  ];
}

export function impactSummary(work, azure) {
  const p95 = maxLatency(azure);
  const risk = revenueAtRisk(work);
  return {
    affectedSegments: ['Strategic Canada storefronts', 'West US growth accounts using dimensional shipping'],
    revenueAtRiskUsd: risk,
    peakP95LatencyMs: p95,
    customerSignals: work.emails.length,
    executive: `Checkout p95 peaked at ${p95}ms after release 2.8.1 and customer reports point to dimensional shipping stores. Estimated revenue at risk in the sample signal is $${risk.toLocaleString('en-US')}.`
  };
}
