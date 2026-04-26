# Deployment

## Docker

```bash
docker build -t releaseops-pilot .
docker run --rm -p 8080:8080 --env COPILOT_RUNTIME=demo releaseops-pilot
```

## Azure Container Apps

Prerequisites:

- Azure CLI
- Azure Developer CLI for `azure.yaml`, or Bicep directly
- Container registry access

Deploy with Azure Developer CLI:

```bash
azd up
```

Or deploy the Bicep template:

```bash
az group create --name rg-releaseops-pilot --location westus2
az deployment group create \
  --resource-group rg-releaseops-pilot \
  --template-file infra/main.bicep \
  --parameters appName=releaseops-pilot image=<registry>/releaseops-pilot:latest
```

## GitHub Pages

The static product site is in `website/`. The workflow in `.github/workflows/pages.yml` publishes the folder to GitHub Pages when changes land on `main`.

Update the repository settings to enable Pages from GitHub Actions, then push the repository.

## Production notes

- Use managed identity or workload identity for Azure credentials.
- Store Copilot and GitHub tokens as platform secrets.
- Keep `COPILOT_RUNTIME=sdk` only in environments where authenticated Copilot SDK usage is approved.
- Log run metadata without storing secrets or raw customer data.
- Require human approval before publishing issues externally, sending customer updates, or deploying mitigations.
