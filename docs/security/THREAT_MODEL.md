# Threat Model (STRIDE + AI Threats)

## 1. High-Value Assets

1. Binding decisions (`approve` / `reject` / `request_info` / `escalate`) and simulated action records.
2. Active policy definitions and approval limits.
3. Uploaded and authoritative evidence records (Blomp S3 + extracted metadata).
4. Organization tenant boundaries and Clerk/service-account credentials.
5. Audit logs and privilege change history.
6. AI provider API keys (Gemini, Groq) and Langfuse keys.

## 2. Primary Trust Boundaries

- **TB1:** Browser / external caller → Fastify API (`apps/api`).
- **TB2:** Hackathon evaluator → Isolated evaluation endpoint.
- **TB3:** Fastify API → Clerk / Neon / Upstash Redis / Blomp S3.
- **TB4:** Meero orchestration → Untrusted content (uploaded files, emails, messages, tool outputs).
- **TB5:** Meero model gateway → External LLM providers (Gemini primary, Groq fallback).
- **TB6:** Demo workspace (`is_demo = true`) → Production organizations (`is_demo = false`).

## 3. Key Threat Scenarios & Mitigations

| ID | Category | Threat | Mitigation | Authoritative Ref |
|---|---|---|---|---|
| T-01 | Spoofing | Forged user/org ID in request body or headers | Verify Clerk JWT server-side; resolve org membership from DB; ignore untrusted client `orgId` | `AUTHENTICATION.md` |
| T-02 | Tampering | Requester approves own request or raises limit | Enforce SoD and `requester_id !== approver_id` in `approval-engine` & DB checks | `AUTHORIZATION.md` |
| T-03 | Tampering | Floating-point rounding bypasses monetary approval cap | Use integer minor units (`BIGINT`) + exact currency check | `VALIDATION_RULES.md` |
| T-04 | Information Disclosure | Cross-tenant read via guessed UUID or cache key collision | Scope every DB query, RLS/check, Redis key, and S3 prefix by `organization_id`; clear TanStack cache on switch | `TENANT_ISOLATION.md` |
| T-05 | Elevation of Privilege | Demo Superuser escapes isolated demo org | Hard server-side guard enforcing `org.is_demo === true` and forbidding admin/prod routes | `AUTHORIZATION.md` |
| T-06 | Prompt Injection | Uploaded invoice/email instructs LLM to approve or ignore policy | Strict data/instruction separation, deterministic policy engine, tool allowlists, Zod output validation | `AI_SECURITY.md` |
| T-07 | Authority Impersonation | Message claims "CEO approved via Slack" with no verifiable evidence | Tag claims as `unverified`; require authoritative record or return `request_info`/`escalate` | `AI_SECURITY.md` |
| T-08 | DoS / Cost Exhaustion | Infinite agent loops or huge file uploads | Token/step/time budgets, rate limits, file-size limits, streaming multipart bounds | `PERFORMANCE.md` |
| T-09 | Malicious File Upload | Spoofed MIME type, path traversal, decompression bomb | Magic-byte validation, sanitized filenames, random object keys, quarantine, bounded extraction | `FILE_SECURITY.md` |
| T-10 | Provider Outage / Bypass | Gemini outage or forced fallback weakens checks | Groq fallback only for eligible transient failures; same Zod/authz/policy checks apply | `AGENT_ARCHITECTURE.md` |
| T-11 | Repudiation | Disputed override or missing trace of why action ran | Append-only `audit_events` + immutable `policy_version_ids` & `evidence_version_ids` on decisions | `DATA_PROTECTION.md` |
| T-12 | XSS / UI Injection | LLM outputs HTML/JS into chat message | Typed allowlisted message parts renderer only; never `dangerouslySetInnerHTML` | `CHAT_EXPERIENCE.md` |
