# Bulk Testing Guide

1. Sign in and open **Advanced Controls → Developer Console → Judge Bulk Evaluation** at `/developer/judge`.
2. Use the deterministic prompt builder or start from `examples/judge/`.
3. Paste/upload `{ "cases": [...] }`, then click **Validate**. Case IDs must be unique UUIDs and each case must be self-contained.
4. Start evaluation. The Redis-backed job accepts one batch at a time and serially dispatches cases at least three seconds apart.
5. Review the pollable table. It shows queue counts, actual organizer-shaped result, expected decision (if given), pass/fail, and latency. Inspect the complete payload/result JSON and export JSON or CSV after completion.

`expected` is testing metadata only. The server invokes the shared isolated evaluator with `case.request` only, so expected decisions cannot influence an outcome. The deterministic case latency is checked against a 30-second response deadline; a late result is reported as `timed_out` rather than completed. The evaluator makes no model or external-document call.

Sample files:

- `single-case.json` — one verified expense approval.
- `paired-cases.json` — the same refund wording with a changed authoritative transaction date.
- `bulk-10-cases.json` and `bulk-100-cases.json` — structurally valid self-contained batches.

The bulk job state has a 24-hour cache TTL. Do not treat the workspace as a durable audit system; export the results you need.

## Executed sample verification

On 2026-12-20, all four files were parsed with `JudgeBulkPayloadSchema` and evaluated locally through `@meero/decision-engine`: `single-case.json` approved; `paired-cases.json` produced `approve,reject`; all 10 entries in `bulk-10-cases.json` and all 100 entries in `bulk-100-cases.json` produced and matched `approve`.
