# Responsible AI notes

ReleaseOps Pilot generates operational recommendations, not autonomous production changes.

## Intended use

- Triage customer-impacting software regressions.
- Summarize evidence across Microsoft 365, telemetry, GitHub, and runbooks.
- Draft incident, release, and communication artifacts for human review.

## Human oversight

The app does not send customer updates, open issues, flip feature flags, deploy code, or run shell commands. It drafts the work and marks approvals required.

## Evidence and uncertainty

Each hypothesis includes evidence and confidence. Missing evidence should remain visible instead of being filled with assumptions.

## Privacy

- Synthetic sample data is used in demo mode.
- Live deployments should filter sensitive customer data before storage.
- Secrets are read from environment variables and excluded from artifacts.

## Failure modes and mitigations

| Risk | Mitigation |
| --- | --- |
| Incorrect root cause | Show confidence, supporting evidence, and alternative hypotheses |
| Overconfident customer language | Customer update is drafted and requires approval |
| Unsafe production action | SDK permission handler denies shell and write operations |
| Sensitive data leakage | Do not persist tokens; redact customer records before sharing artifacts |
| Tool outage | Demo mode and clear source labels keep workflow understandable |

## Evaluation checklist

- Evidence attached to each recommendation
- Rollback and success metrics included
- Human approval clearly marked
- Customer-facing language reviewed by an operator
- Generated artifacts stored with run ID and timestamp
