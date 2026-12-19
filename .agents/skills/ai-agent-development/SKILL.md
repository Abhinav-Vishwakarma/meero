---
name: ai-agent-development
description: Build Meero's runtime AI orchestration and provider-agnostic Gemini/Groq model gateway via Vercel AI SDK.
---

# AI Agent Development Skill

Follow `AGENTS.md` for global governance. Distinguish **runtime Meero agents** (enforced in code) from development-agent skills.

- **Purpose:** Implement structured, budgeted, auditable runtime AI orchestration with Google Gemini primary and Groq fallback.
- **When to use:** Working on `packages/model-gateway`, `packages/agent-core`, or LLM extraction/explanation steps.
- **When not to use:** Deterministic policy/permission math (use `policy-engine-development` or `auth-and-authorization`).
- **Required context:** `docs/architecture/AGENT_ARCHITECTURE.md`, `docs/security/AI_SECURITY.md`, `docs/architecture/EVENT_ARCHITECTURE.md`.
- **Preconditions:** Zod input/output schemas defined; tool allowlist specified; budgets configured.
- **Workflow:** (1) Call models strictly through `packages/model-gateway` (Gemini primary → Groq fallback on eligible transient/429/timeout failures only). (2) Separate system instructions from untrusted content. (3) Validate every LLM output, tool arg, and tool result with Zod. (4) Authorize every tool pre-execution. (5) Enforce `maxSteps`, token budgets, and timeouts. (6) Emit genuine SSE events and redacted Langfuse/DB `model_usage`.
- **Security considerations:** LLM is never final authority for permissions/limits/policy publish. Never expose secrets or private chain-of-thought. Never fallback because a valid decision is unfavorable.
- **Validation requirements:** Structured-output tests, fallback-trigger & non-trigger tests, prompt-injection/authority-impersonation adversarial tests.
- **Expected deliverables:** Modular pipeline step/adapter, Zod schemas, telemetry, adversarial tests.
- **Completion checklist:** Provider-agnostic · Zod validated · Tool allowlisted · Budgets enforced · Redacted traces.
- **Common failure patterns:** Importing Gemini/Groq directly in domain code · Treating claims as facts · Unbounded agent loops · Logging raw prompts/secrets.
- **References:** `AGENT_ARCHITECTURE.md`, `AI_SECURITY.md`, `ADR-0002`.
