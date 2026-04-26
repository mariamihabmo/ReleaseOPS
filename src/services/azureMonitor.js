import { readProjectJson } from '../lib/readJson.js';

export function checkoutLatencyKql(service = 'checkout-api') {
  return `
requests
| where cloud_RoleName == "${service}"
| where timestamp > ago(2h)
| summarize p95=percentile(duration, 95), failures=countif(success == false) by bin(timestamp, 5m), operation_Name
| order by timestamp asc
`;
}

export async function queryAzureSignals({ service = 'checkout-api', live = false } = {}) {
  const workspaceId = process.env.AZURE_MONITOR_WORKSPACE_ID;
  const token = process.env.AZURE_MONITOR_BEARER_TOKEN;

  if (live && workspaceId && token) {
    const kql = checkoutLatencyKql(service);
    const response = await fetch(`https://api.loganalytics.io/v1/workspaces/${workspaceId}/query`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ query: kql })
    });

    if (!response.ok) {
      throw new Error(`Azure Monitor query failed with ${response.status}`);
    }

    return {
      source: 'azure-monitor-live',
      kql,
      result: await response.json()
    };
  }

  const data = await readProjectJson('data/azure-signals.json');
  return {
    source: 'sample-azure-monitor-snapshot',
    kql: checkoutLatencyKql(service),
    ...data
  };
}
