@description('Application name')
param appName string = 'releaseops-pilot'

@description('Azure region')
param location string = resourceGroup().location

@description('Container image')
param image string

@secure()
@description('Optional GitHub Copilot or GitHub token stored as a Container App secret')
param copilotToken string = ''

resource logs 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: '${appName}-logs'
  location: location
  properties: {
    sku: { name: 'PerGB2018' }
    retentionInDays: 30
  }
}

resource env 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: '${appName}-env'
  location: location
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: logs.properties.customerId
        sharedKey: logs.listKeys().primarySharedKey
      }
    }
  }
}

resource app 'Microsoft.App/containerApps@2024-03-01' = {
  name: appName
  location: location
  properties: {
    managedEnvironmentId: env.id
    configuration: {
      ingress: {
        external: true
        targetPort: 8080
      }
      secrets: empty(copilotToken) ? [] : [
        {
          name: 'copilot-token'
          value: copilotToken
        }
      ]
    }
    template: {
      containers: [
        {
          name: 'web'
          image: image
          env: concat([
            { name: 'PORT', value: '8080' }
            { name: 'COPILOT_RUNTIME', value: empty(copilotToken) ? 'demo' : 'sdk' }
          ], empty(copilotToken) ? [] : [
            { name: 'COPILOT_GITHUB_TOKEN', secretRef: 'copilot-token' }
          ])
          resources: {
            cpu: json('0.5')
            memory: '1Gi'
          }
        }
      ]
      scale: {
        minReplicas: 0
        maxReplicas: 3
      }
    }
  }
}

output url string = 'https://${app.properties.configuration.ingress.fqdn}'
