# Module Boundaries & Ownership

Every package in Meero owns one cohesive capability and exposes a minimal, explicit public API via `src/index.ts`. Direct imports into another module's internal files are prohibited.

## 1. Module Catalog

| Module | Layer | Responsibility | Owns DB Tables | External Adapters |
|---|---|---|---|---|
| `packages/config` | Foundation | Shared TS/ESLint configs, typed env loader primitives | None | None |
| `packages/contracts` | Contracts | Zod schemas, API DTOs, SSE event schemas, permission constants, error codes | None | None |
| `packages/ui` | Presentation | Semantic design tokens, Motion presets, logo SVGs, shadcn & AI Elements wrappers | None | None |
| `packages/observability` | Infra | Pino logger factory, correlation IDs, redacted Langfuse tracer | None | Langfuse |
| `packages/cache` | Infra | Redis client interface, namespaced cache, rate limiter, lock helper | None | Upstash Redis |
| `packages/storage` | Infra | S3-compatible path-style storage adapter, hashing, signed URLs | None | Blomp S3 |
| `packages/database` | Data | Drizzle client, schema registry, migrations, transaction helpers | All schema defs (re-exported by domain) | Neon PostgreSQL |
| `packages/events` | Infra | Typed SSE event emitter, sequence numbering, persistence bridge | `execution_events` | None |
| `packages/identity` | Security | Clerk token verification adapter, human & AI service-account identity mapping | `service_accounts` | Clerk |
| `packages/authorization` | Security | `resource:action:scope` evaluator, SoD, approval limits, delegations | `role_assignments`, `delegations`, `privilege_audit` | None |
| `packages/organizations` | Domain | Orgs, departments, memberships, isolated demo org lifecycle | `organizations`, `departments`, `memberships` | None |
| `packages/conversations` | Domain | Conversations, typed message parts, attachment references | `conversations`, `messages` | None |
| `packages/model-gateway` | AI Infra | Provider-agnostic Vercel AI SDK gateway (Gemini primary, Groq fallback), budgets, usage tracking | `model_usage` | Google Gemini, Groq |
| `packages/policy-engine` | Domain | Versioned policy CRUD/publish/retire, deterministic rule evaluation | `policies`, `policy_versions`, `policy_rules` | None |
| `packages/evidence-engine` | Domain | Evidence intake, MIME/magic-byte metadata, authority ranking, claim verification | `evidence_items`, `evidence_versions`, `claims` | None |
| `packages/risk-engine` | Domain | Conflict detection, missing-info analysis, risk scoring signals | `risk_assessments` | None |
| `packages/decision-engine` | Domain | Combines policy + evidence + risk into validated decision (`approve`/`reject`/`request_info`/`escalate`) | `decisions`, `policy_evaluations` | None |
| `packages/approval-engine` | Domain | Human review queues, approval/override transitions, expiry, SoD checks | `approval_requests`, `approval_actions` | None |
| `packages/action-simulator` | Domain | Dry-run simulated execution of approved actions (hackathon default) | `simulated_actions` | None |
| `packages/agent-core` | Orchestration | Coordinates full decision pipeline, tool allowlists, budgets, SSE events | `agent_runs`, `tool_calls` | None |
| `packages/evaluation` | Quality | Deterministic fixtures, paired-case & adversarial runners | None | None |
| `apps/api` | Entrypoint | Fastify server, middleware, REST/SSE routes, Swagger UI, hackathon endpoint | None | Fastify |
| `apps/web` | Entrypoint | Next.js UI shells, chat, dashboards, Fumadocs public docs | None | Next.js |

## 2. Boundary Principles

- **Pure domain core:** `policy-engine`, `risk-engine`, `decision-engine`, and `authorization` rule evaluators must accept typed interfaces and remain testable without PostgreSQL, Redis, HTTP, or LLM calls.
- **No business logic in entrypoints:** `apps/api` route handlers parse/validate/authorize/delegate/serialize. `apps/web` components render/collect input/dispatch hooks.
- **No generic utility dumping grounds:** Do not create `packages/utils` or `lib/misc.ts`. Place helpers next to the domain that owns them.
- **Explicit adapter interfaces:** External services (Clerk, Gemini, Groq, Neon, Redis, Blomp, Langfuse) sit behind typed interfaces injected at the composition root (`apps/api` bootstrap).
- **Consolidation rule:** Before creating a new package, confirm it cannot live cleanly as a subfolder inside an existing module. Only extract when ownership and dependency boundaries warrant it.
