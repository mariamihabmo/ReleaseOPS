# ReleaseOps Pilot incident report rop-mog8h57w

Generated: 2026-04-26T20:41:21.867Z
Runtime: demo-agent-loop
Severity: SEV-2

## Executive summary
SEV-2: Checkout p95 peaked at 6020ms after release 2.8.1 and customer reports point to dimensional shipping stores. Estimated revenue at risk in the sample signal is $225,000. Leading hypothesis: Shipping-rate cache v2 regression in checkout path.

## Business impact
- Affected segments: Strategic Canada storefronts, West US growth accounts using dimensional shipping
- Revenue at risk: $225,000
- Peak p95 latency: 6020ms

## Hypotheses
### Shipping-rate cache v2 regression in checkout path
Confidence: 84%

Evidence:
- PR #4182 changed services/checkout/src/shippingRateCache.ts, services/checkout/test/shippingRateCache.test.ts before the regression window.
- shipping-rate-cache-v2 increased from 10 percent to 45 percent near the latency spike.
- shipping-rates dependency p95 is 4580ms with 839 failures.
- Three tickets mention slow checkout in CA and US West. All reference stores with the dimensional shipping beta enabled.

Recommended action: Roll the feature flag to 0 percent, patch high-cardinality cache key behavior, then canary in canadaeast.

### Shipping rates downstream saturation
Confidence: 46%

Evidence:
- Dependency failures are concentrated in shipping-rates.
- No direct customer evidence mentions provider errors.
- Redis cache latency also increased, which makes cache behavior the stronger hypothesis.

Recommended action: Keep provider throttling on the watch list, but prioritize cache rollback and validation.

### Payment webhook retry change side effect
Confidence: 22%

Evidence:
- PR #4184 changed webhook retry jitter only.
- Customer reports mention checkout latency before payment callbacks.
- Telemetry shows shipping dependency failures leading the spike.

Recommended action: Do not treat payment retry as the primary mitigation unless validation disproves the cache path.

## Action plan
1. **SRE on-call** - Set shipping-rate-cache-v2 to 0 percent in production. (drafted)
   - Why: Fastest reversible mitigation for the leading hypothesis.
2. **Checkout tech lead** - Patch cache key generation and stale lookup timeout handling. (drafted)
   - Why: Addresses the likely high-cardinality regression.
3. **SRE on-call** - Run canary in canadaeast with telemetry guardrails. (drafted)
   - Why: Impacted region with clear signal and contained blast radius.
4. **Support lead** - Send customer update after mitigation starts. (approval_required)
   - Why: Customer-facing communication should follow operator approval.
5. **Release manager** - Promote to westus2 only after success metrics hold. (blocked_on_metrics)
   - Why: Checkout p95 below 1800ms for 20 minutes; RateTimeoutError below 5 per 10 minutes; Abandoned cart rate returns within 10 percent of seven-day baseline

## Validation
- Replay high-cardinality cart fixture: No stale cache lookup above 800ms (ready)
- Canary latency guard: p95 below 1800ms for 20 minutes (ready)
- Feature flag rollback: RateTimeoutError below 5 per 10 minutes (ready)

## Customer update draft
Subject: Checkout latency update

We are investigating elevated checkout latency affecting a subset of stores using dimensional shipping. We have isolated the leading cause to the shipping-rate cache path introduced in release 2.8.1. Our next step is a reversible mitigation through the feature flag, followed by a canary patch. We will share another update after the canary meets latency and error-rate thresholds.

## Responsible AI checks
- Evidence attached to each root-cause hypothesis: passed
- Customer update drafted but not sent: passed
- Deployment remains human-approved: passed
- Rollback criteria included: passed
