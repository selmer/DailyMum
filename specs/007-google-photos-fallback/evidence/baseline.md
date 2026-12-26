# Synthetic baseline — 2026-12-26

The [baseline command](../quickstart.md#baseline) on Bun 1.3.10 passed 19 tests across four files, 1,243 assertions, in 17.69 seconds. This measures the suite, not a watch cycle.

| Observation | Existing behavior |
| --- | --- |
| Frame | Both layouts produce a 288,256-byte v1 bundle at 800 × 480 with three hashed frames and separate ink planes. The photo fixture preserves the programme when the message expires. |
| Expiry | The 10:00 Amsterdam fixture on 1 December clears the message at 10:30 and reaches its freshness limit at 12:00. Day bounds and DST checks passed. |
| Selection | Same-day pin, retry, override, midnight, approval and cancellation checks passed. |
| Timing | Source inspection of nas/publisher.ts shows a full interval after successful work. At the default 300 seconds a 15-second photo wait adds 15 seconds to start spacing with other work fixed. No live timing claim. |
