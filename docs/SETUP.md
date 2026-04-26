# Setup

## Local demo

```bash
npm install --omit=optional
npm test
npm run demo
npm start
```

Open `http://localhost:8080` and run the sample investigation.

## Live GitHub Copilot SDK runtime

```bash
npm install
export COPILOT_RUNTIME=sdk
export COPILOT_GITHUB_TOKEN=<token-with-copilot-access>
export COPILOT_MODEL=gpt-5
npm start
```

The SDK path creates a Copilot session, registers custom tools, uses a restrictive permission handler, and asks the agent to return the app's structured incident response schema.

## Optional live services

### GitHub

```bash
export GITHUB_TOKEN=<token>
export GITHUB_REPOSITORY=owner/repo
```

### Azure Monitor

```bash
export AZURE_MONITOR_WORKSPACE_ID=<workspace-id>
export AZURE_MONITOR_BEARER_TOKEN=<token>
```

### Work IQ

```bash
npm install -g @microsoft/workiq
workiq accept-eula
workiq mcp
```

The MCP server is declared in `mcp.json` for compatible clients.

## APM

```bash
apm install
apm audit --ci
```

`apm.yml` declares agent instructions, recommended agent packages, and MCP setup.
