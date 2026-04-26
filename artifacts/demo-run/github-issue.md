# [SEV-2] Checkout latency regression after 2.8.1

Run ID: rop-mog8h57w

## Customer impact
Customer escalations indicate approximately $225,000 revenue at risk across strategic and growth accounts.

## Leading hypothesis
Shipping-rate cache v2 regression in checkout path

## Evidence
- PR #4182 changed services/checkout/src/shippingRateCache.ts, services/checkout/test/shippingRateCache.test.ts before the regression window.
- shipping-rate-cache-v2 increased from 10 percent to 45 percent near the latency spike.
- shipping-rates dependency p95 is 4580ms with 839 failures.
- Three tickets mention slow checkout in CA and US West. All reference stores with the dimensional shipping beta enabled.

## Mitigation
- Reduce shipping-rate-cache-v2 to 0 percent.
- Patch cache key behavior for high-cardinality carts.
- Canary in canadaeast, then westus2 after success metrics hold.

## Owners
Lena Ortiz, Marcus Lee
