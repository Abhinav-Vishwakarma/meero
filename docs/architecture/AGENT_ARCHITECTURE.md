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

Meero routes generative requests through an **environment-driven, quota-aware, circuit-breaker-protected 5-model priority chain** plus dedicated specialized model lanes:

### Generative Priority Chain (Default)
1. **Gemini 3.5 Flash Lite** (`gemini-3.5-flash-lite`) — Gemini primary
2. **Gemini 3.1 Flash Lite** (`gemini-3.1-flash-lite`) — Gemini secondary
3. **`openai/gpt-oss-120b`** — Groq fallback 1
4. **`qwen/qwen3.8-27b`** — Groq fallback 2
5. **`openai/gpt-oss-20b`** — Groq fallback 3

### Specialized Models
- **`gemini-decision-2`** (`ENABLE_DECISIONS_API`) — batched `noul` / `choice` / `score` semantic checks, claim classification, deception indicators, and risk scoring (`0` output tokens).
- **`meta-llama/llama-prompt-guard-2-86m`** (`ENABLE_PROMPT_GUARD`) — optional lightweight prompt-injection detection on untrusted input.

### Capabilities
- **Environment-based configuration:** `MODEL_ROUTING_CONFIG_JSON` overrides default models & RPM/RPD/TPM/TPD limits without code changes.
- **Distributed quota & rate-limit tracking:** `QuotaStore` interface (`InMemoryQuotaStore` + `createRedisQuotaStore` via `@meero/cache`) tracks RPM, RPD, TPM, TPD, and Groq `Retry-After` / `x-ratelimit-*` headers.
- **Circuit breakers:** Per-model `closed` → `open` → `half_open` state machine prevents retry storms.
- **Context & capability filtering:** Skips models lacking structured-output support or exceeding `maxContextTokens`.
- **Automatic fallback:** Trigger fallback **only** on eligible provider failures (`429`, `5xx`, timeout, transient error, quota exhaustion).
- **Non-eligible fallback triggers (NEVER fallback for these):**
  - Authorization or tenant-isolation denial
  - Invalid decision outcome (e.g., model returned a valid `reject` or `escalate`)
  - Input/output Zod validation failure (`AI_INVALID_OUTPUT`)
- **Graceful exhaustion:** Throws typed `ALL_MODELS_EXHAUSTED` — **never** fabricates a decision.
- **Observability:** Safe aggregate availability, remaining quotas, circuit states, latency, and fallback counts exposed via `MetricsCollector` / `GET /api/v1/metrics` (`audit:read` required).

## 4. Runtime Guardrails & Tool Execution

- Explicit tool allowlist per agent/service account.
- Pre-execution authorization check before every tool call.
- Zod validation of **both** tool arguments and tool results.
- Execution timeout and bounded retry per tool.
- Cycle/recursion guard (`maxSteps` / `maxIterations`).
- Fail-closed behavior on ambiguous state or failed tool validation.
