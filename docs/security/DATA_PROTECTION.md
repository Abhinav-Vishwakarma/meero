# Data Protection, Privacy & Retention

## 1. Data Classification

| Tier | Examples | Handling |
|---|---|---|
| **Public** | Marketing site, Fumadocs user guides, public API schemas | Standard CDN/public caching |
| **Internal** | Operational metrics, non-sensitive config | Authenticated org access |
| **Confidential** | Policies, requests, evidence files, decisions, audit logs | Encrypted in transit (TLS 1.2+) and at rest; strict tenant scoping; redacted logs |
| **Restricted** | API keys, Clerk secrets, service-account key hashes, PII, raw credentials | Never in logs, traces, browser storage, or LLM prompts; env/secret-manager only |

## 2. Logging & Observability Redaction

- Pino structured logger redacts: `authorization`, `cookie`, `set-cookie`, `*.password`, `*.apiKey`, `*.secret`, `*.token`, `*.clientKey`.
- Langfuse AI traces store redacted summaries, token counts, latency, model/provider, and fallback flag — **never** full raw secrets, credentials, unnecessary PII, or private chain-of-thought.
- Browser storage (`localStorage`, `sessionStorage`, IndexedDB, persisted Zustand) must **never** store tokens, confidential evidence, authorization decisions, or sensitive server data.

## 3. Retention & Deletion Policy (Baseline)

| Entity | Retention Policy |
|---|---|
| `audit_events`, `privilege_audit_events` | Immutable, append-only; retained per org compliance requirement (default 1 year minimum in prod) |
| `decisions`, `policy_versions`, `evidence_versions` | Versioned and immutable for decision reproducibility |
| `execution_events`, `tool_calls`, `model_usage` | Configurable retention (e.g., 90 days hot in DB, archive/purge policy for demo org) |
| Demo organization data (`is_demo = true`) | Fictional data only; safely resettable on schedule |
| Upstash Redis entries | Short TTLs only; never relied upon for durable history |

## 4. Secrets & Environment Hygiene

- Provide `.env.example` documenting variable names with dummy placeholders only.
- Validate all required environment variables at startup using Zod (`packages/config`).
- Rotate keys immediately if exposure is suspected and log in `docs/tracking/SECURITY_REGISTER.md`.
