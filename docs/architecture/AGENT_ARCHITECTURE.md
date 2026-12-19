# Runtime Agent Architecture & Model Gateway

This document defines Meero's **runtime** AI Decision Firewall pipeline and its provider-agnostic model gateway.

> **Important distinction:** Runtime Meero agent capabilities are enforced strictly in TypeScript/Zod application code. Markdown files under `.agents/skills/` govern **development coding agents** only.

## 1. Core Domain Pipeline

Every decision request moves through the canonical Meero domain chain:

```text
Actor → Action → Resource → Context → Policy → Evidence → Claims
      → Evaluation → Decision → Approval → Simulated Action → Audit
```

### Separated Pipeline Stages (`packages/agent-core`)

1. **Request normalization:** Canonicalize input, currency minor units, timestamps, actor/org scope, and correlation ID.
2. **Intent extraction (LLM):** Extract structured intent and requested action into a strict Zod schema.
3. **Claim extraction (LLM):** Extract discrete claims made by the requester or attached text (tagged as *unverified claims*, never facts).
4. **Policy resolution (deterministic):** Fetch active, effective-dated policy versions matching org, department, category, and action.
5. **Evidence retrieval (authorized adapters):** Retrieve uploaded and authoritative system records scoped strictly to `organization_id` and permitted scope.
6. **Evidence authority resolution (deterministic):** Rank evidence by source authority (e.g., signed system ledger > verified invoice > unverified email > requester statement).
7. **Deterministic rule evaluation (`policy-engine`):** Evaluate numeric thresholds, dates, permissions, and mandatory evidence requirements without using an LLM.
8. **Exception handling (deterministic):** Check whether a valid, active, approved exception applies.
9. **Conflict resolution (`risk-engine`):** Detect contradictions between authoritative records of equal or higher authority.
10. **Missing-information handling (`risk-engine`):** Identify required evidence that is absent (distinguish *missing* from *violated*).
11. **Decision validation (`decision-engine`):** Produce one of the four canonical decisions validated against Zod:
    - `approve` — policy satisfied with sufficient authoritative evidence (or valid approved exception).
    - `reject` — verified policy violation or disqualifying authoritative contradiction.
    - `request_info` — required authoritative evidence is missing; **missing info must not automatically become rejection**.
    - `escalate` — conflicting authoritative records, out-of-limit approval, or policy-mandated human review.
12. **Human review (`approval-engine`):** Route escalations, overrides, and threshold-exceeding requests to authorized reviewers (enforcing separation of duties and no self-approval).
13. **Action simulation (`action-simulator`):** Execute dry-run simulated action only (hackathon requirement).
14. **Audit logging:** Persist immutable audit events, policy version IDs, evidence version IDs, and redacted run metadata.

## 2. Core Decision Principles

- **The LLM is never the final authority** for permissions, transaction limits, policy publication, or sensitive action execution.
- **Persuasive language is not evidence.** Urgent or persuasive framing must never cause either automatic approval *or* automatic rejection.
- **Confidence scores are non-authoritative** hints only; never gate security decisions on model self-reported confidence.
- **Structured outputs everywhere:** Every LLM call specifies a strict Zod schema; invalid outputs are retried within budget or fail closed.

## 3. Provider-Agnostic Model Gateway (`packages/model-gateway`)

Meero uses **Google Gemini** as the primary AI provider and **Groq** as the fallback provider, accessed through the **Vercel AI SDK**.

### Capabilities
- **Environment-based configuration:** `AI_PRIMARY_PROVIDER=gemini`, `AI_PRIMARY_MODEL`, `AI_FALLBACK_PROVIDER=groq`, `AI_FALLBACK_MODEL`, per-stage overrides where needed.
- **Automatic fallback:** Trigger fallback **only** on eligible provider failures:
  - HTTP `429` / rate limit exhaustion
  - `500` / `502` / `503` / `504` upstream outage
  - Connection / request timeout
  - Transient provider SDK error
- **Non-eligible fallback triggers (NEVER fallback for these):**
  - Authorization or tenant-isolation denial
  - Invalid decision outcome (e.g., model returned a valid `reject` or `escalate`)
  - Input validation failure
  - Prompt-injection block
- **Capability detection:** Declare structured-output, streaming, tool-calling, and token-limit support per provider/model adapter.
- **Budgets & limits:** Configurable max retries, per-call timeout, per-run iteration cap, and token/cost budget.
- **Observability:** Record `provider`, `model_name`, `is_fallback`, `input_tokens`, `output_tokens`, `estimated_cost_microusd`, `latency_ms`, and `status` in `model_usage` and redacted Langfuse traces.
- **Zero business coupling:** Domain engines never import Gemini or Groq SDKs directly.

## 4. Runtime Guardrails & Tool Execution

- Explicit tool allowlist per agent/service account.
- Pre-execution authorization check before every tool call.
- Zod validation of **both** tool arguments and tool results.
- Execution timeout and bounded retry per tool.
- Cycle/recursion guard (`maxSteps` / `maxIterations`).
- Fail-closed behavior on ambiguous state or failed tool validation.
