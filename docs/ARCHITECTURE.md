# Architecture

ReleaseOps Pilot is a small web product with an embedded agent runtime. The same workflow runs in two modes:

- **Demo mode** - deterministic local loop over sample Work IQ, Azure, GitHub, and runbook data.
- **SDK mode** - GitHub Copilot SDK session with the same tools registered as custom tool handlers.

![Architecture](assets/architecture.svg)

## Data flow

1. The operator opens the web app and describes a production regression.
2. The API invokes `runReleaseOpsWorkflow`.
3. `runtimeFactory` chooses demo mode or the GitHub Copilot SDK runtime.
4. The runtime registers and calls tools for customer signals, telemetry, GitHub context, and validation.
5. The workflow returns structured JSON containing evidence, hypotheses, action plan, validation, and artifacts.
6. The browser renders the investigation and drafts.

## Agent loop

```mermaid
flowchart LR
  A[Operator request] --> B[Plan]
  B --> C[Collect Work IQ signals]
  B --> D[Query Azure Monitor]
  B --> E[Inspect GitHub delivery context]
  C --> F[Rank hypotheses]
  D --> F
  E --> F
  F --> G[Run validation plan]
  G --> H[Package issue, report, update, canary checklist]
  H --> I[Human approval]
```

## Trust boundaries

| Boundary | Control |
| --- | --- |
| Agent to shell | Denied in SDK permission handler |
| Agent to file writes | Denied; artifacts are returned through the app schema |
| Customer communication | Draft only, human approval required |
| Deployment | Checklist only, human approval required |
| Secrets | Environment variables, never persisted in run artifacts |
| Sample data | Synthetic; safe for demos and CI |

## Live tool surfaces

- Work IQ MCP server via `mcp.json`
- Azure Monitor REST query path in `src/services/azureMonitor.js`
- GitHub REST path in `src/services/githubContext.js`
- Validation plan builder in `src/services/validation.js`
