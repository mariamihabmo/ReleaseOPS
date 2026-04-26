# Azure Monitor KQL reference

```kql
requests
| where cloud_RoleName == "checkout-api"
| where timestamp > ago(2h)
| summarize p95=percentile(duration, 95), failures=countif(success == false) by bin(timestamp, 5m), operation_Name
| order by timestamp asc
```

```kql
dependencies
| where cloud_RoleName == "checkout-api"
| where timestamp > ago(2h)
| summarize p95=percentile(duration, 95), failures=countif(success == false), count() by target, name
| order by failures desc
```
