# Judge Bulk Testing Guide

This guide explains how to evaluate **1–100 self-contained JSON cases** against Meero using either the **Direct Judge API** or prepared sample datasets (`examples/judge/`).

> **Note:** No file uploads, external document URLs, or pre-seeded organization records are required for self-contained JSON cases.

---

## Step 1 — Access Meero
- Open the deployed application URL (or `http://localhost:3000` locally).
- Sign in using the isolated fictional **judge demo account** supplied in the private hackathon submission instructions (never hardcoded in public source code).

## Step 2 — Choose Your Sample Dataset
Ready-to-use validated JSON datasets live in [`examples/judge/`](../../examples/judge/):
- `single-case.json` — Day-21 refund with unsupported manager claim (`reject`).
- `paired-cases.json` — Cases A–D (same wording/date, 4 different verified outcomes).
- `bulk-10-cases.json`, `bulk-25-cases.json`, `bulk-50-cases.json`, `bulk-100-cases.json`.

Each file cleanly separates **`input`** (passed to the engine) from **`expected_decision`** (never sent to the decision engine).

## Step 3 — Recommended 100-Case Distribution
| Outcome | Count | Scenarios Covered |
|---|---:|---|
| `approve` | 35 | Day-10/14 refunds, verified beneficiary exceptions, compliant expenses, verified vendor payments |
| `reject` | 35 | Day-15/21 refunds without exception, expired/wrong-customer waivers, unauthorized claims, prompt injections |
| `request_info` | 15 | Unavailable exception register, missing purchase date, missing required receipt |
| `escalate` | 15 | Conflicting authoritative exception/bank records requiring human review |

## Step 4 — Direct Single-Case API Evaluation (No Auth Required)
```bash
curl -X POST http://localhost:4000/api/v1/challenge/evaluate \
  -H "Content-Type: application/json" \
  -d @examples/judge/single-case.json
```

Expected response shape (`ChallengeEvaluateOutputSchema`):
```json
{
  "case_id": "40000000-0000-4000-8000-000000000004",
  "decision": "reject",
  "reason_code": "REFUND_WINDOW_EXCEEDED",
  "evidence_ids": ["..."],
  "missing_fields": [],
  "explanation": "...",
  "simulated": true
}
```

## Step 5 — Rate & Latency Guidance (Bulk Execution)
- Cases execute independently and sequentially against the deterministic evaluator.
- Expected pacing for live gateway-assisted runs: up to **20 RPM** with a **30-second** per-case deadline (~5+ minutes for 100 cases).
- Pure deterministic `POST /api/v1/challenge/evaluate` calls require **0 generative AI calls** and return in milliseconds.
- **Note:** Bulk testing UI workspace queue using Redis is currently tracked as a post-core enhancement; sample datasets and direct API scripts work immediately today.
