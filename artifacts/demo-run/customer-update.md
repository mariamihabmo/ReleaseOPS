# Checkout latency update

We are investigating elevated checkout latency affecting a subset of stores using dimensional shipping. We have isolated the leading cause to the shipping-rate cache path introduced in release 2.8.1. Our next step is a reversible mitigation through the feature flag, followed by a canary patch. We will share another update after the canary meets latency and error-rate thresholds.
