import { readProjectJson } from '../lib/readJson.js';

export async function collectWorkSignals({ query = 'checkout latency', customer = 'all' } = {}) {
  const data = await readProjectJson('data/workiq-signals.json');
  const normalized = `${query} ${customer}`.toLowerCase();
  const emails = data.emails.filter((item) => {
    const haystack = `${item.subject} ${item.snippet} ${item.region} ${item.customerTier}`.toLowerCase();
    return normalized.split(/\s+/).some((term) => term && haystack.includes(term));
  });

  return {
    source: process.env.WORKIQ_MCP_ENABLED === 'true' ? 'workiq-mcp' : 'sample-workiq-snapshot',
    query,
    emails: emails.length ? emails : data.emails,
    teams: data.teams,
    documents: data.documents,
    people: data.people,
    summary: `${data.emails.length} customer escalations, ${data.teams.length} Teams updates, ${data.documents.length} runbook section, ${data.people.length} owners.`
  };
}
