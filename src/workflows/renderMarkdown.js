export function renderIncidentMarkdown(run) {
  const lines = [];
  lines.push(`# ${run.artifacts?.incidentReport?.title || `Incident report ${run.runId}`}`);
  lines.push('');
  lines.push(`Generated: ${run.generatedAt}`);
  lines.push(`Runtime: ${run.runtime}`);
  lines.push(`Severity: ${run.severity}`);
  lines.push('');
  lines.push('## Executive summary');
  lines.push(run.executiveSummary);
  lines.push('');
  lines.push('## Business impact');
  lines.push(`- Affected segments: ${run.businessImpact.affectedSegments?.join(', ') || 'n/a'}`);
  lines.push(`- Revenue at risk: $${Number(run.businessImpact.revenueAtRiskUsd || 0).toLocaleString('en-US')}`);
  lines.push(`- Peak p95 latency: ${run.businessImpact.peakP95LatencyMs || 'n/a'}ms`);
  lines.push('');
  lines.push('## Hypotheses');
  for (const h of run.hypotheses || []) {
    lines.push(`### ${h.title}`);
    lines.push(`Confidence: ${Math.round((h.confidence || 0) * 100)}%`);
    lines.push('');
    lines.push('Evidence:');
    for (const e of h.evidence || []) lines.push(`- ${e}`);
    lines.push('');
    lines.push(`Recommended action: ${h.recommendedAction}`);
    lines.push('');
  }
  lines.push('## Action plan');
  for (const step of run.actionPlan || []) {
    lines.push(`${step.step}. **${step.owner}** - ${step.action} (${step.status})`);
    lines.push(`   - Why: ${step.why}`);
  }
  lines.push('');
  lines.push('## Validation');
  for (const check of run.validation?.checks || []) {
    lines.push(`- ${check.name}: ${check.expected} (${check.status})`);
  }
  lines.push('');
  lines.push('## Customer update draft');
  lines.push(`Subject: ${run.artifacts?.customerUpdate?.subject || ''}`);
  lines.push('');
  lines.push(run.artifacts?.customerUpdate?.body || '');
  lines.push('');
  lines.push('## Responsible AI checks');
  for (const check of run.responsibleAiChecks || []) {
    lines.push(`- ${check.check}: ${check.status}`);
  }
  lines.push('');
  return lines.join('\n');
}
