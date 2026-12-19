---
name: fastify-api-development
description: Implement Fastify REST routes with Zod validation, Swagger/OpenAPI docs, authz, and error envelopes.
---

# Fastify API Development Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Build thin, strongly typed, well-documented Fastify endpoints adhering to Meero API and security standards.
- **When to use:** Adding or modifying endpoints under `apps/api`.
- **When not to use:** Pure domain rules (put in owning `packages/*-engine`).
- **Required context:** `docs/architecture/API_CONTRACTS.md`, `docs/engineering/VALIDATION_RULES.md`, `docs/engineering/ERROR_HANDLING.md`, `docs/security/PERMISSION_MATRIX.md`.
- **Preconditions:** Shared Zod schemas defined in `packages/contracts`; owning domain service ready.
- **Workflow:** (1) Register route with Zod params/query/body/response schemas. (2) Add `@fastify/swagger` tags, summary, and fictional examples (never Scalar). (3) Enforce AuthN + `authorize()` + `organization_id` scope. (4) Support `X-Request-Id` and `Idempotency-Key` where mutating. (5) Delegate to domain package and serialize validated response. (6) Write contract + negative-authz tests.
- **Security considerations:** Deny by default; rate limits; bounded payload sizes; gate internal/admin Swagger routes; keep hackathon endpoint strictly isolated with exact contract.
- **Validation requirements:** Integration/contract tests covering `200`/`201`, `400`, `401`, `403`, `404`, `422`, and cross-tenant denial.
- **Expected deliverables:** Thin route handler, Zod schemas, Swagger metadata, tests.
- **Completion checklist:** No business logic in handler · Swagger updated · Error envelope compliant · No leaked stacks/secrets.
- **Common failure patterns:** Trusting client `orgId` · Missing response schema · Adding extra fields to hackathon endpoint · Using Scalar.
- **References:** `API_CONTRACTS.md`, `VALIDATION_RULES.md`, `ERROR_HANDLING.md`, `PERMISSION_MATRIX.md`.
