import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { runReleaseOpsWorkflow, DEFAULT_REQUEST } from '../src/workflows/runWorkflow.js';
import { renderIncidentMarkdown } from '../src/workflows/renderMarkdown.js';

const outDir = resolve(process.env.RELEASEOPS_ARTIFACT_DIR || 'artifacts/demo-run');
await mkdir(outDir, { recursive: true });

const run = await runReleaseOpsWorkflow(DEFAULT_REQUEST, { mode: process.env.COPILOT_RUNTIME || 'demo' });
await writeFile(resolve(outDir, 'run.json'), JSON.stringify(run, null, 2));
await writeFile(resolve(outDir, 'incident-report.md'), renderIncidentMarkdown(run));
await writeFile(resolve(outDir, 'github-issue.md'), `# ${run.artifacts.githubIssue.title}\n\n${run.artifacts.githubIssue.body}\n`);
await writeFile(resolve(outDir, 'customer-update.md'), `# ${run.artifacts.customerUpdate.subject}\n\n${run.artifacts.customerUpdate.body}\n`);

console.log(`Run ID: ${run.runId}`);
console.log(`Severity: ${run.severity}`);
console.log(run.executiveSummary);
console.log(`Artifacts written to ${outDir}`);
