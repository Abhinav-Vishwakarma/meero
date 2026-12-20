# PROMPTS.md — AI-Assisted Development Log

This file is a genuine, chronological record of AI-assisted development for **Meero** (**M**ulti-source **E**vidence **E**valuation and **R**isk **O**rchestration).

## Rules

- Record only genuine prompts, approaches, feedback, and **actual** test/verification outcomes.
- Never fabricate historical prompts or development activities.
- Never include credentials, API keys, private records, or sensitive personal data.
- Clearly disclose any pre-built components, UI registries, or starter templates used.

---

## Entry 001 — Phase 0: Engineering Foundation and Agent Governance

- **Date:** 2026-12-19
- **Task:** `MEERO-001` — Establish repository documentation, agent governance, skills, rules, branding, and tracking foundation.
- **Prompt / Instruction Summary:** Act as principal software architect, senior security engineer, UX engineer, database architect, and engineering manager. Inspect the fresh repository and establish a comprehensive, practical engineering foundation for **Meero** (renamed from initial draft name) with Gemini primary + Groq fallback AI gateway, Fumadocs public documentation, Swagger/OpenAPI (`@fastify/swagger` + `@fastify/swagger-ui`), Gemini-inspired design system using Vercel AI Elements, finalized color tokens and Geist typography, TanStack Query + Zustand separation, Clerk + scoped RBAC, Neon/Drizzle, Upstash Redis, Blomp S3, strict validation, AI security threat model, reusable skills, Cursor rules, and project tracking. Do not implement business features yet.
- **Initial Approach:**
  1. Inspected `C:\meero` — confirmed empty Git repository on branch `main` with remote `origin` (`github.com/Abhinav-Vishwakarma/meero.git`) and no existing commits or code.
  2. Applied all override requirements cleanly from the start: **Meero** identity everywhere, **Swagger** replacing Scalar, **Fumadocs** for public docs, **Google Gemini + Groq** model gateway, and finalized branding tokens/UX rules.
  3. Structured single-source-of-truth docs under `docs/{architecture,security,design,engineering,product,tracking,adr}/`, root `AGENTS.md` / `README.md` / `PROMPTS.md`, `.cursor/rules/*.mdc`, `.agents/skills/*/SKILL.md`, `assets/brand/*.svg`, and `scripts/README.md`.
- **Problems Discovered:**
  - The initial specification contained conflicting items overridden by later sections (project name, Scalar vs. Swagger, missing Fumadocs, single model provider vs. Gemini+Groq fallback, incomplete branding tokens). Resolved by enforcing the override sections across every file and documenting ADRs for traceability.
  - Because no `package.json`, TypeScript config, or source code exists yet, build/lint/test commands cannot be executed in Phase 0. Explicitly recorded as pending in `PROJECT_TRACKER.md` and `CURRENT_STATE.md`.
- **Human Feedback:** Pending user review of Phase 0 foundation.
- **Revised Approach:** N/A (initial foundation pass).
- **Tests and Actual Results:**
  - No application build/test scripts exist yet.
  - Performed automated consistency grep checks verifying zero stray legacy brand references, zero stray Scalar references, valid relative markdown references, and presence of all required files. (See Phase 0 completion report for exact output.)
- **Final Changes:** Created governance, architecture, security, design, engineering, product, tracking, ADR, Cursor rules, 22 reusable skills, and minimal SVG brand assets. Zero business features implemented.
- **Pre-built Components Disclosed:** None used in Phase 0 (future phases will disclose shadcn/ui, Vercel AI Elements, Fumadocs, Lucide React, etc.).
- **Known Limitations:** Monorepo scaffolding (`package.json`, `turbo.json`, `tsconfig.json`), automated dependency-boundary checks, CI workflows, and application code are intentionally deferred to Phase 1+.

---

## Entry 002 — Phase 1: Monorepo Scaffolding, Config & Contracts (`MEERO-002`)

- **Date:** 2026-12-19
- **Task:** `MEERO-002` — Scaffold pnpm + Turborepo monorepo, strict TypeScript configs, ESLint, dependency-boundary checks, `packages/config`, `packages/contracts`, `.env.example`, and GitHub Actions CI.
- **Prompt / Instruction Summary:** Execute `MEERO-002` using Plan → Review → Implement → Validate → Document. Present implementation plan for approval before writing code. Keep foundation modular, lightweight, and extensible.
- **Initial Approach:** Proposed plan with zero empty placeholder apps/packages, `@meero/config` (shared tsconfigs + Zod env loader), `@meero/contracts` (`zod`-only shared schemas), zero-dep boundary/docs scripts, and GitHub Actions CI. User approved plan.
- **Problems Discovered:**
  - First `eslint .` run reported `no-undef` for `process` and `console` in `scripts/*.mjs`.
  - Fixed by adding a `files: ['scripts/**/*.mjs']` readonly globals block in `eslint.config.mjs`.
- **Human Feedback:** Plan approved as proposed.
- **Tests and Actual Results:**
  - `node scripts/check-boundaries.mjs` → PASSED (2 workspace packages, 0 cycles).
  - `node scripts/check-docs-links.mjs` → PASSED (109 files, 0 legacy brand refs).
  - `pnpm run typecheck` → PASSED (2/2).
  - `pnpm run lint` → PASSED (0 errors, 0 warnings).
  - `pnpm run test` → PASSED (7/7: 5 in `@meero/contracts`, 2 in `@meero/config`).
  - `pnpm run build` → PASSED (2/2).
- **Final Changes:** Added root workspace tooling, `@meero/config`, `@meero/contracts`, verification scripts, and CI workflow; updated tracking docs.
- **Known Limitations:** No database, auth, AI gateway, or web/api app code yet (scheduled for `MEERO-003`–`MEERO-007`).

---

## Entry 003 — Phase 2: Database, Infrastructure Adapters, Identity, AuthZ & Storage (`MEERO-003`)

- **Date:** 2026-12-19
- **Task:** `MEERO-003`
- **Prompt / Instruction Summary:** Implement the approved `MEERO-003` plan (Docker Compose PG+Redis, Drizzle schemas/migrations/demo seed, local vs. Neon/Upstash env switching, Clerk AuthN + RBAC/tenant isolation, Blomp S3 path-style adapter, strict env validation, `.env.example`, dev scripts, tests).
- **Problems Discovered & Fixed:**
  - TypeScript narrowing in `packages/cache/src/client.ts` fixed by checking `config.driver === 'upstash'` directly.
  - `@clerk/backend` `verifyToken` options do not include `issuer`; explicitly verified `payload.iss === config.issuer` after signature check.
  - `@meero/database` lacked a unit test file; added `src/tenant-scope.test.ts`.
  - `drizzle-kit generate` resolved `.js` ESM extensions poorly from `src/`; pointed `drizzle.config.ts` to compiled `./dist/schema/index.js`.
- **Tests and Actual Results:**
  - `node scripts/check-boundaries.mjs` → PASSED (7 pkgs, 0 cycles).
  - `node scripts/check-docs-links.mjs` → PASSED (143 files, 0 legacy refs).
  - `pnpm run typecheck` → PASSED (9/9).
  - `pnpm run lint` → PASSED (0 errors, 0 warnings).
  - `pnpm run test` → PASSED (23/23 across 7 packages).
  - `pnpm run build` → PASSED (7/7).
  - `pnpm run db:generate` → PASSED (13 tables in `drizzle/0000_optimal_living_lightning.sql`).
- **Known Limitations:** Live Docker Compose migrate/seed, Blomp S3 smoke test (`ISS-002`), and live Clerk token check pending environment credentials.

---

## Entry 004 — Phase 3: Gemini/Groq Model Gateway & Deterministic Decision Engine (`MEERO-004`)

- **Date:** 2026-12-19
- **Task:** `MEERO-004`
- **Prompt / Instruction Summary:** Plan and implement the provider-agnostic Vercel AI SDK gateway (Gemini primary, Groq fallback) and pure deterministic decision firewall engine (`approve`/`reject`/`request_info`/`escalate`, simulated actions only, adversarial & paired-case tests, zero auth/DB dependency).
- **Tests and Actual Results:**
  - `node scripts/check-boundaries.mjs` → PASSED (9 pkgs, 0 cycles).
  - `node scripts/check-docs-links.mjs` → PASSED (164 files, 0 legacy refs).
  - `pnpm run typecheck` → PASSED (11/11).
  - `pnpm run lint` → PASSED (0 errors, 0 warnings).
  - `pnpm run test` → PASSED (37/37 across 9 packages: incl. 5 gateway + 9 decision-engine tests).
  - `pnpm run build` → PASSED (9/9).
- **Known Limitations:** Automated tests use deterministic mock executors (no live Gemini/Groq calls). Exact organizer evaluation endpoint shape remains tracked under `ISS-001` for `MEERO-005`.

---

## Entry 005 — Phase 5: Fastify Platform API, Swagger, SSE Events & Observability (`MEERO-006`)

- **Date:** 2026-12-19
- **Task:** `MEERO-006`
- **Prompt / Instruction Summary:** Plan and implement modular Fastify API with Swagger UI, Clerk JWT verification, scoped RBAC, tenant isolation, correlation IDs, error envelopes, rate limiting, SSE streaming (replay/heartbeat/cancellation), Pino redaction, health/readiness, and metrics — without bypassing `ISS-001` or implementing blocked `MEERO-005`.
- **Problems Discovered & Fixed:**
  - Added `@types/node` to `packages/events` for `node:crypto` and `AbortController`.
  - Re-exported `type Logger` from `@meero/observability` and typed `MeeroFastifyApp` cleanly to satisfy Fastify v5 strict `exactOptionalPropertyTypes`.
  - Added top-level `password`/`apiKey`/`secret`/`token`/`clientKey` paths to Pino `REDACT_PATHS` after unit test caught top-level `apiKey` not matching `*.apiKey`.
- **Tests and Actual Results:**
  - `node scripts/check-boundaries.mjs` → PASSED (12 pkgs, 0 cycles).
  - `node scripts/check-docs-links.mjs` → PASSED (189 files, 0 legacy refs).
  - `pnpm run typecheck` → PASSED (12/12).
  - `pnpm run lint` → PASSED (0 errors, 0 warnings).
  - `pnpm run test` → PASSED (46/46 across 12 packages).
  - `pnpm run build` → PASSED (12/12).
- **Known Limitations:** In-memory `RunEventStore` and `InMemoryRateLimiter` used by default for offline testability; live DB/Redis wiring happens at deployment. Blocked `MEERO-005` / `ISS-001` route remains excluded.

---

## Entry 006 — Phase 6: Web Design Tokens, Shells, AI Elements Chat & Activity UI (`MEERO-007`)

- **Date:** 2026-12-19
- **Task:** `MEERO-007`
- **Prompt / Instruction Summary:** Plan and implement `@meero/ui` design tokens/Motion/logo/cards and `apps/web` (Next.js 15, Tailwind v4, 6 shells, TanStack Query + Zustand separation, real SSE client & Activity Timeline, Gemini-inspired chat workbench, P0 routes).
- **Pre-built / Third-Party Components Disclosed:** `lucide-react`, `motion`, `@tanstack/react-query`, `zustand`, `next/font/google` (`Geist` & `Geist_Mono`). Token-driven conversational primitives follow the Vercel AI Elements / shadcn/ui pattern cleanly without installing external registry boilerplate offline.
- **Tests and Actual Results:**
  - `node scripts/check-boundaries.mjs` → PASSED (14 pkgs, 0 cycles).
  - `node scripts/check-docs-links.mjs` → PASSED (218 files, 0 legacy refs).
  - `pnpm run typecheck` → PASSED (14/14).
  - `pnpm run lint` → PASSED (0 errors).
  - `pnpm run test` → PASSED (14/14 packages).
  - `pnpm run build` → PASSED (14/14 incl. `next build` 9 routes).
- **Known Limitations:** Live Clerk wrapper, Fumadocs public docs, and Playwright E2E/axe-core browser suite are scheduled for `MEERO-008`. Note `next build` logged a benign info warning that the Next.js ESLint plugin isn't installed in root ESLint config.

---

## Entry 007 — Phase 7: Public Docs, Accessibility (`axe-core`), QA & Deployment (`MEERO-008`)

- **Date:** 2026-12-19
- **Task:** `MEERO-008`
- **Prompt / Instruction Summary:** Remove Playwright from project scope; add searchable public documentation under `apps/web/src/app/docs/`, `axe-core` accessibility tests without Playwright, AWS Amplify & Railway deployment configs, deployment/rollback/smoke runbook, and hackathon submission checklist.
- **Problems Discovered & Fixed:**
  - Ignored auto-generated `**/next-env.d.ts` in `eslint.config.mjs` to eliminate triple-slash-reference lint error after `next build`.
- **Tests and Actual Results:**
  - `node scripts/check-boundaries.mjs` → PASSED (14 pkgs, 0 cycles).
  - `node scripts/check-docs-links.mjs` → PASSED (226 files, 0 legacy refs).
  - `pnpm run typecheck` → PASSED (22/22).
  - `pnpm run lint` → PASSED (0 errors, 0 warnings).
  - `pnpm run test` → PASSED (14/14 incl. `axe-core` + WCAG AA contrast).
  - `pnpm run build` → PASSED (14/14 incl. `next build` 16 pages).
- **Known Limitations:** Live AWS Amplify, Railway, Neon, Upstash, and Blomp provisioning require user credentials and explicit release authorization. `MEERO-008` is marked `VERIFIED` (not `DONE`) until live URLs exist.

---

## Entry 008 — Enhancement: Gemini Decision 2 Hybrid Decisions API Adapter (`MEERO-011`)

- **Date:** 2026-12-19
- **Task:** `MEERO-011`
- **Prompt / Instruction Summary:** Plan and implement an optional, feature-flagged Gemini Decision 2 (`gemini-decision-2`) Decisions API adapter supporting `noul`/`choice`/`score`, batched checks, calibrated thresholds, quota/timeout/retry guards, preserving Gemini Flash Lite + Groq fallback and keeping the deterministic policy engine as final authority. Register without modifying completed tasks.
- **Problems Discovered & Fixed:**
  - Zod `z.discriminatedUnion` requires `ZodObject` options directly; moved `.refine()` uniqueness check onto the `options` array inside `ChoiceQuestionSchema`.
- **Tests and Actual Results:**
  - `node scripts/check-boundaries.mjs` → PASSED (14 pkgs, 0 cycles).
  - `node scripts/check-docs-links.mjs` → PASSED (230 files, 0 legacy refs).
  - `pnpm run typecheck` → PASSED (14/14).
  - `pnpm run lint` → PASSED (0 errors, 0 warnings).
  - `pnpm run test` → PASSED (14/14 incl. `decisions-adapter.test.ts` + `hybrid-benchmark.test.ts`).
  - `pnpm run build` → PASSED (14/14 incl. `next build`).
- **Known Limitations:** Automated tests use deterministic injectable mock transports (zero live API calls). Live AI Studio Decisions API endpoint/key smoke check pending user credentials.

---

## Entry 009 — Enhancement: Multi-Model Routing, Quotas, Circuit Breakers & Prompt Guard (`MEERO-012`)

- **Date:** 2026-12-19
- **Task:** `MEERO-012`
- **Prompt / Instruction Summary:** Plan and implement configurable 5-model priority routing (`gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` → `openai/gpt-oss-120b` → `qwen/qwen3.8-27b` → `openai/gpt-oss-20b`), specialized `gemini-decision-2` & optional `meta-llama/llama-prompt-guard-2-86m`, Redis-compatible RPM/RPD/TPM/TPD quotas, Groq rate-limit/`Retry-After` parsing, circuit breakers, context-limit filtering, dashboard metrics, and graceful exhaustion.
- **Tests and Actual Results:**
  - `node scripts/check-boundaries.mjs` → PASSED (14 pkgs, 0 cycles).
  - `node scripts/check-docs-links.mjs` → PASSED (238 files, 0 legacy refs).
  - `pnpm run typecheck` → PASSED (14/14).
  - `pnpm run lint` → PASSED (0 errors, 0 warnings).
  - `pnpm run test` → PASSED (14/14 incl. `router.test.ts`).
  - `pnpm run build` → PASSED (14/14 incl. `next build`).
- **Known Limitations:** Automated tests use deterministic mocks; live Gemini/Groq/Prompt Guard smoke tests await API keys.

---

## Entry 010 — Live Fix & Verification: Gemini Decision 2 Official Schema (`MEERO-011` → `DONE`)

- **Date:** 2026-12-19
- **Task:** `MEERO-011`
- **Prompt / Instruction Summary:** Align the Decisions API REST adapter with the official schema (keyed `questions` object, `instructions`, `criteria`, keyed `answers` for `noul`/`choice`/`score`), run live tests for all 3 types, verify end-to-end hybrid decision evaluation, and update the Project Tracker.
- **Problems Discovered & Fixed:**
  - Live probe confirmed `questions` is a keyed object with `instructions` and `criteria` (record for `choice`, array for `score`), and `answers` is a keyed object returning `noul`/`choice`/`score` + `probabilities`/`legend` + `usage.total_output_tokens: 0`.
  - Added `fetch: 'readonly'` to `scripts/**/*.mjs` globals in `eslint.config.mjs`.
- **Tests and Actual Results:**
  - Live `noul`/`choice`/`score` probe: **HTTP 200** (`402ms`, `320` in / `0` out).
  - Live end-to-end hybrid evaluation: **PASS** (`764ms`, `470` in / `0` out → `request_info` / `UNVERIFIED_AUTHORITY_CLAIM`, `simulatedAction: skipped`).
  - Workspace `typecheck` (22/22), `lint` (0 errors), `test` (14/14), `build` (14/14) all **PASSED**.

---

## Entry 011 — UI Redesign Phase A: Audit & Design Specifications (`MEERO-013`)

- **Date:** 2026-12-19
- **Task:** `MEERO-013`
- **Prompt / Instruction Summary:** Audit existing `apps/web` & `packages/ui`, plan premium Galxe/Gemini/Linear-inspired redesign with role-based navigation and animated landing page, create/update design docs, and register tasks in `PROJECT_TRACKER.md`.
- **Changes:** Created `ROLE_NAVIGATION.md`, `UI_FLOW_REGISTRY.md`, `MOTION_GUIDELINES.md`, `LANDING_PAGE_SPEC.md`; updated `DESIGN_SYSTEM.md`, `PAGE_REGISTRY.md`, and registered `MEERO-013`–`MEERO-017` in `PROJECT_TRACKER.md`.
- **Checks:** `check:boundaries` and `check:docs` passed. No implementation code modified in Phase A.

---

## Entry 012 — UI Redesign Phase B+D: Token Polish & Role-Based Collapsible Shell (`MEERO-014`)

- **Date:** 2026-12-19
- **Task:** `MEERO-014`
- **Prompt / Instruction Summary:** Polish Meero design tokens and redesign the global application shell with an animated collapsible sidebar, persisted `sidebarCollapsed` preference, tooltips, mobile drawer, collapsible permission-aware nav groups, `Cmd/Ctrl+K` command palette, breadcrumbs, role indicator, theme switcher, and remove dev-only copy.
- **Problems Discovered & Fixed:**
  - First `next build` failed on stale `.next` vendor chunk cache (`motion-dom@12.43.0.js`); cleared `apps/web/.next` and rebuilt cleanly (`16/16` pages).
- **Tests and Actual Results:**
  - `check:boundaries` (14 pkgs, 0 cycles), `check:docs` (248 files, 0 legacy refs), `typecheck` (14/14), `lint` (0 errors), `test` (14/14 incl. nav filtering, Zustand state, `axe-core`), clean `next build` (16/16 pages) all **PASSED**.

---

## Entry 013 — UI Redesign Phase H: Cinematic Public Landing Page (`MEERO-015`)

- **Date:** 2026-12-19
- **Task:** `MEERO-015`
- **Prompt / Instruction Summary:** Build the Galxe-inspired public landing page at `/` with all 13 sections, original wireframe SVGs, floating pill nav, animated aurora + diamond grid + Meero monogram, interactive fictional decision demo, paired-case showcase, developer API snippet, security band, and footer.
- **Tests and Actual Results:**
  - `check:boundaries` (14 pkgs, 0 cycles), `check:docs` (251 files, 0 legacy refs), `typecheck` (14/14), `lint` (0 errors), `test` (14/14), `build` (14/14 incl. `next build` 16/16 pages; `/` `9.44 kB`) all **PASSED**.

---

## Entry 014 — `MEERO-018` Repair Phase P0.1: Chat Attachment Picker, Demo Eval API & Decision 2 Signals

- **Date:** 2026-12-19
- **Task:** `MEERO-018` (Repair Phase P0.1)
- **Prompt / Instruction Summary:** Pause visual redesign and perform a P0 frontend-backend functionality audit and repair. Approved repair plan Phase P0.1: wire real file attachment picker and chat submission to a live backend evaluation endpoint with optional `gemini-decision-2` advisory signals and real SSE events.
- **Problems Discovered & Fixed:**
  - `ChatWorkbench` used a local stub without a real `<input type="file">` picker or backend API submission.
  - Fixed `env.DECISIONS_API_ENDPOINT` typo and `exactOptionalPropertyTypes` spread when wiring `evaluateSemanticSignals` in `apps/api/src/server.ts`.
  - Added `@meero/model-gateway` dependency to `apps/api` and re-exported `ModelUsageRecord` from `@meero/observability`.
- **Tests and Actual Results:**
  - `node scripts/check-boundaries.mjs` → **PASSED** (`14` packages, `0` cycles).
  - `node scripts/check-docs-links.mjs` → **PASSED** (`252` files, `0` legacy refs).
  - `pnpm run typecheck` → **PASSED** (`14/14`).
  - `pnpm run lint` → **PASSED** (`0` errors, `0` warnings).
  - `pnpm run test` → **PASSED** (`14/14`, incl. new Fastify `.inject()` demo route tests).
  - `pnpm run build` → **PASSED** (`14/14`, incl. `next build` `16/16` pages).
- **Known Limitations:** `server.ts` still has placeholder `checkReadiness` and `resolveActor` until P0.4; real Blomp evidence upload (`POST /api/v1/evidence`), interactive `/evidence`, inline `request_info` form, and `/conversations`/`/requests` persistence remain for P0.2–P0.3. Live Docker PG/Redis + browser smoke testing remain for P0.4.

---

## Entry 015 — Complete End-to-End Meero Product Implementation (`MEERO-018`, `MEERO-019`)

- **Date:** 2026-12-19
- **Task:** `MEERO-018` (`DONE`), `MEERO-019` (`VERIFIED`)
- **Prompt / Instruction Summary:** Complete Meero as a fully functional, multi-tenant AI decision firewall end-to-end in one pass: organization onboarding, company document upload/parsing (PDF/DOCX/MD/TXT/CSV/JSON/images via Blomp S3), policy management, evidence verification, persistent AI assistant with real attachments & org policies, requests/decisions/missing-info resubmit, human approvals with SoD, exceptions, React Flow workflows, paired-case Simulation Lab, real DB analytics (Recharts), AI agents, model usage, developer API keys/webhooks, immutable audit trail, notifications, settings, auth/legal drafts, and live runtime verification against Docker PostgreSQL & Redis.
- **Problems Discovered & Fixed:**
  - `@tanstack/react-table` resolved to v9 alpha by default; pinned stable `@tanstack/react-table@8.21.2`.
  - Drizzle union `.returning({ ... })` failed TS check in `developer.ts`; switched to `.returning()` and mapped explicit fields.
  - Re-exported Drizzle helpers (`and`, `asc`, `desc`, `eq`, `inArray`, `isNull`, `sql`) from `@meero/database` so `apps/api` respects clean module boundaries.
  - Aligned `sourceType` mapping (`mapEvidenceSourceType`) and `ApprovedExceptionInput` fields with shared `@meero/contracts` Zod schemas.
  - Removed 1 unused import (`queryKeys`) in `apps/web/src/app/model-usage/page.tsx`.
- **Pre-built / Third-Party Components Disclosed:** `@fastify/multipart`, `mammoth`, `pdf-parse`, `@tanstack/react-table` v8, `recharts`, `@xyflow/react` (plus existing `lucide-react`, `motion`, `@tanstack/react-query`, `zustand`, `zod`).
- **Tests and Actual Results:**
  - `db:generate` / `db:migrate` / `db:seed` → **PASSED** (28 tables migrated + demo org seeded).
  - `check:boundaries` (`14` pkgs, `0` cycles) & `check:docs` (`303` files, `0` legacy refs) → **PASSED**.
  - `typecheck` (`26/26`), `lint` (`0` errors, `0` warnings), `test` (`14/14`), `build` (`14/14`, Next.js `40/40` pages) → **PASSED**.
  - Live E2E (`scripts/verify-e2e-live.mjs` against running API, Docker PG16, Redis7, Blomp S3) → **PASSED** (11/11 checks incl. real Blomp upload `driver=blomp`, doc approve, policy publish, `request_info` → verified receipt → `approve`, paired-case diff, `401`/`403` isolation).
- **Known Limitations:** Privacy & Terms pages are clearly marked draft pending legal review; `/sign-in` and `/sign-up` bridge directly to Demo Workspace & onboarding until production Clerk hosted domain is configured; external actions remain simulated (`HACKATHON_SIMULATION_ONLY=true`); live cloud provisioning (Amplify, Railway, Neon, Upstash) awaits release authorization.


---

## Entry 016 — Conversational Company Knowledge Retrieval / RAG (`MEERO-020`)

- **Date:** 2026-12-19
- **Task:** `MEERO-020` (`VERIFIED`)
- **Prompt / Instruction Summary:** Audit and implement conversational company knowledge retrieval (intent routing between knowledge Q&A, decision evaluation, follow-ups, and general chat; Gemini Embedding 2 + pgvector HNSW + FTS hybrid search; chunking with section/page citations; conversation memory; tenant/role scoping; missing/conflict responses; natural Gemini/Groq replies).
- **Problems Discovered & Fixed:**
  - `docker-compose.yml` used `postgres:16-alpine` without `pgvector`; updated to `pgvector/pgvector:pg16` (volume preserved) and wrote additive `0002_knowledge_pgvector.sql`.
  - Fixed `GatewayError` 2-arg constructor signature, `ModelUsageRecord.status` (`'success' | 'failed'`), and `exactOptionalPropertyTypes` on `failureCategory`.
  - Added `FormData` and `Blob` readonly globals to `eslint.config.mjs` for `scripts/**/*.mjs`.
- **Tests and Actual Results:**
  - `check:boundaries` (`14` pkgs, `0` cycles), `check:docs` (`316` files, `0` legacy refs), `typecheck` (`26/26`), `lint` (`0` errors, `0` warnings), `test` (`14/14` incl. `chunker.test.ts`, `intent-router.test.ts`, `embeddings-adapter.test.ts`), `build` (`14/14`, Next.js `40/40` pages) all **PASSED**.
- **Known Limitations:** Recreating the local Postgres container with `pgvector/pgvector:pg16`, applying `0002_knowledge_pgvector.sql`, and running `POST /api/v1/knowledge/reindex` remain pending user execution in Docker.


---

## Entry 017 — Qdrant-Based Organizational Knowledge & RAG (`MEERO-021`)

- **Date:** 2026-12-19
- **Task:** `MEERO-021` (`VERIFIED`)
- **Prompt / Instruction Summary:** Replace `pgvector` with Qdrant (`@meero/vector-store` via `@qdrant/js-client-rest`), keep PostgreSQL purely relational with transactional outbox sync, add 13-field Qdrant payload + indexes, 9-intent router, PG revalidation before RAG context, UI indexing status/reindex controls, and 8-question live acceptance script.
- **Problems Discovered & Fixed:**
  - `@qdrant/js-client-rest` v1.17+ uses `client.query()` (modern Query API) rather than deprecated `.search()`; updated `qdrant-adapter.ts` cleanly.
  - Removed deprecated `0002_knowledge_pgvector.sql` and restored `postgres:16-alpine` in `docker-compose.yml`.
- **Tests and Actual Results:**
  - `db:generate` + `db:migrate` (31 purely relational tables), `check:boundaries` (`15` pkgs, `0` cycles), `check:docs` (`322` files, `0` legacy refs), `typecheck` (`15/15`), `lint` (`0` errors, `0` warnings), `test` (`15/15`), `build` (`15/15`, Next.js `40/40` pages) all **PASSED**.
- **Known Limitations:** Live Qdrant container startup (`docker compose up -d qdrant`) and live execution of `scripts/verify-qdrant-rag-live.mjs` are pending user run.

---

## Entry 018 — Deception Challenge Compliance & Company Records Hub (`MEERO-022`–`MEERO-025`)

- **Date:** 2026-12-20
- **Task:** `MEERO-022`, `MEERO-023`, `MEERO-024` (`PARTIAL`), `MEERO-025`
- **Prompt / Instruction Summary:** Implement the approved `meero-challenge-and-records-plan.md` across Phases A–D: challenge correctness (date-window rules, `missingFields`, beneficiary-scoped exceptions, register availability semantics, isolated provisional `POST /api/v1/challenge/evaluate`), centralized schema-driven Company Records Hub (11 modules, AI CSV prompt generator, formula-safe CSV export, validated import preview/commit), policy rule extraction, and expanded Simulation Lab paired cases.
- **Problems Discovered & Fixed:**
  - `apps/web/src/lib/demo-scenarios.ts` lacked the newly required `missingFields` array; fixed across all 4 demo fixtures.
  - Next.js `.next` cache threw `Invariant: no direct app page entry found for /_not-found` after adding `/records/[type]`; fixed with a clean `.next` rebuild (41/41 routes).
  - `transactionDate` and `vendorBankVerified` belong at the top level of `DecisionRequestInputSchema`, not inside strict `evidence[].facts`; fixed in `apps/api/src/routes/simulations.ts` and `apps/api/src/api.test.ts`.
  - Case B in `api.test.ts` initially included an unverified `claimsPriorApproval: true` claim without an `approvedByRole` record, causing the engine to correctly return `request_info`; updated Case B fixture to reflect a clean verified beneficiary-scoped exception (`approve`).
- **Tests and Actual Results:**
  - `check:boundaries`: PASSED (15 packages, 0 cycles).
  - `check:docs`: PASSED (331 files scanned, 0 legacy brand refs).
  - `typecheck`: PASSED (15/15 packages).
  - `lint`: PASSED (exit code 0).
  - `@meero/decision-engine test`: PASSED (28/28 tests).
  - `@meero/api test`: PASSED (17/17 tests incl. Challenge Cases A–D).
  - `@meero/web build` (clean `.next`): PASSED (41/41 routes).
  - `@meero/api build`: PASSED.
- **Known Limitations:** `ISS-001` (official organizer API contract) remains unresolved; `MEERO-024` structured UI fields in `/policies/[id]` and verified `company_records` lookup in `/assistant` remain queued; live Qdrant startup and cloud deployment are pending user action.

---

## Entry 019 — Chat-First Product Simplification & Reference-Matched UI (`MEERO-026`)

- **Date:** 2026-12-20
- **Task:** `MEERO-026` (`VERIFIED`)
- **Prompt / Instruction Summary:** Implement the approved `meero-chat-first-plan.md` across all 6 phases: match both attached UI references (electric-blue atmospheric landing page + avatar-free immersive chat app), disable public `/demo`, `/simulations`, and `DEMO_SWITCH_ROLES` UI while keeping `POST /api/v1/challenge/evaluate` and automated tests intact, add 16 permission-aware slash commands, Web Speech API voice input (`en-IN`/`hi-IN`), context-aware record selectors, and inline chat workflow cards.
- **Problems Discovered & Fixed:**
  - `KnowledgeCitation` uses `title` and `sectionHeading` (not `documentTitle` / `sectionTitle`); fixed in `chat-first-assistant.tsx`.
  - `generateAiCsvPrompt` takes `(recordType, opts)` (2 arguments); fixed in `csv-import-card.tsx`.
- **Tests and Actual Results:**
  - `check:boundaries`: PASSED (15 packages, 0 cycles).
  - `check:docs`: PASSED (343 files scanned, 0 legacy brand refs).
  - `typecheck`: PASSED (15/15 packages).
  - `lint`: PASSED (0 errors).
  - `test`: PASSED (28/28 Turbo tasks incl. `@meero/web` 6/6, `@meero/api` 17/17, `@meero/decision-engine` 28/28).
  - `@meero/web build`: PASSED (42/42 Next.js routes).
- **Known Limitations:** Manual browser verification (visual polish, Web Speech mic check across browsers, live CSV import & policy edit flow) and `ISS-001` (official organizer contract) remain open.

---

## Entry 020 — Chat Polish, FK Deletes, Currency Fix & Canvas 2D Star Field (`MEERO-027`)

- **Date:** 2026-12-20
- **Task:** `MEERO-027` (`VERIFIED`)
- **Prompt / Instruction Summary:** Fix document/policy/evidence DELETE 500s and add reactive deleting UI; apply global electric-blue theme with synced dark/light persistence and animated Back buttons; implement approved `meero-chat-polish-plan.md` (GFM Markdown, optimistic user messages, live `Thinking…` timer, deduplicated collapsible references, persistent slash-command threads, collapsible sidebar with Rename/Copy/Delete menu, INR/`lakh` parsing, full-viewport landing page with Canvas 2D star field).
- **Tests and Actual Results:**
  - `pnpm run typecheck`: PASSED (15/15 packages).
  - `pnpm run lint`: PASSED (0 errors).
  - `pnpm run test`: PASSED (28/28 Turbo tasks).
  - `@meero/api build`: PASSED.
  - Clean `@meero/web build`: PASSED (42/42 Next.js routes).
- **Known Limitations:** Persisted Neon `ai_usage_logs` table (beyond in-memory `MetricsCollector`) remains queued for a follow-up pass.

---

## Entry 021 — Complete Feature Documentation, Architecture Audit & Manual Testing Suite (`MEERO-028`)

- **Date:** 2026-12-20
- **Task:** `MEERO-028` (`DONE`)
- **Prompt / Instruction Summary:** Create comprehensive Markdown documentation across `docs/README.md`, `docs/features/01-29`, `docs/architecture/*` flows, `docs/audits/*`, `docs/hackathon/*`, and `docs/testing/*` grounded strictly in actual implementation evidence, without modifying application logic.
- **Tests and Actual Results:**
  - `pnpm --filter @meero/decision-engine test`: **28/28 PASS**
  - `pnpm --filter @meero/api test`: **17/17 PASS**
  - `pnpm --filter @meero/web test`: **6/6 PASS**
  - Manual browser & live Qdrant tests honestly marked `NOT_RUN`.
- **Known Limitations:** See `docs/audits/KNOWN_LIMITATIONS.md`.

---

## Entry 022 — Clerk Login, Profile, Logout & Organization Creation Repair (`MEERO-029`)

- **Date:** 2026-12-20
- **Root Cause:** Clerk sessions had no internal user, membership, or owner role. The organization screen also called obsolete `/api/v1/organizations/*` paths.
- **Implemented:** A verified-token, idempotent bootstrap provisions the authenticated Clerk subject and a non-demo owner workspace before chat; organization endpoints are aligned; logout clears cached tenant state.
- **Validation:** `npm.cmd run typecheck` PASS (28/28); `npm.cmd run test` PASS (28/28). Full lint is blocked by pre-existing `scripts/check-infra.mjs` global configuration failure (`URL` undefined).

- **Follow-up:** `POST /api/v1/orgs` previously still required a membership. It now uses the verified Clerk subject to create the internal user, owner membership, and requested first organization when no membership exists; `npm.cmd run typecheck` passed (28/28).

---

## Entry 023 — Policy, Attachment, and SSE Audit (`MEERO-030`)

- **Date:** 2026-12-20
- **Instruction Summary:** Audit policy versioning/Qdrant synchronization, attachment processing, and live SSE activity before modifying application logic.
- **Actual Runtime Evidence:** `/health/ready` reported DB, cache, and Qdrant `ok`; Qdrant health passed. `node scripts/verify-qdrant-rag-live.mjs` failed at authenticated reindex with `401 UNAUTHENTICATED` using its documented demo headers.
- **P0 Findings:** Policy RAG retrieval does not authoritative-revalidate policy chunks against `activeVersionId` and effective dates; attachments are not read/analyzed by AI; the chat UI never opens the existing SSE endpoint and waits for the final POST result.
- **Documents:** `docs/audits/POLICY_VERSIONING_AUDIT.md`, `ATTACHMENT_PROCESSING_AUDIT.md`, `SSE_STREAMING_AUDIT.md`, and associated manual test plans. No runtime application logic changed.

---

## Entry 024 — Critical Audit Repair Start (`MEERO-030`)

- **Date:** 2026-12-20
- **Implemented:** `resolveApplicablePolicyVersions` now governs chat knowledge and deterministic evaluation policy selection by organization, publication, department scope, and effective date. RAG excludes policy chunks outside that resolver. Evidence uploads persist bounded extracted text/status and no longer assume a file is a receipt.
- **Validation:** `npm.cmd run typecheck` PASS (28/28); `pnpm.cmd --filter @meero/api test` PASS (17/17).
- **Remaining:** Durable vector outbox processing, multimodal attachment analysis/record comparison, asynchronous SSE run lifecycle, and authenticated isolated runtime tests remain `IN_PROGRESS`.

- **Railway repair:** Added root `railway.json`, because Railway ignores `apps/api/railway.json` for a repository-root deployment. The root config runs `pnpm install --frozen-lockfile && pnpm --filter @meero/api... build` and starts `node apps/api/dist/server.js`; the filtered build passed locally.

---

## Entry 025 â€” Final Hackathon Sprint Core Repairs (`MEERO-030`)

- **Date:** 2026-12-20
- **Implemented:** Current-policy resolution now covers request resubmission as well as chat decisions. Upload analysis is Zod-validated and explicitly unverified; text/PDF/DOCX fields are extracted while unsupported binary/image inputs are marked unsupported. A transaction identifier may be matched only against the tenant's company records and never verifies an upload automatically.
- **Verification:** API typecheck passed; API tests 17/17; decision-engine challenge suite 28/28; filtered API build passed; workspace production build completed successfully.
- **Deferred by agreed scope:** durable queue/retries, multimodal image extraction, asynchronous SSE job lifecycle, token streaming, durable event history, and live Clerk/Railway browser acceptance tests.

---

## Entry 026 â€” P0 Natural-Language Refund Workflow Repair

- **Date:** 2026-12-20
- **Observed failure:** A normal request to process a refund for `TXN-9001` was routed to general conversation and produced a refusal instead of a simulated decision.
- **Root cause and repair:** The intent regex was too narrow. Natural-language refund actions and contextual eligibility follow-ups now route to the deterministic path. That path resolves exact verified tenant-scoped customer and transaction records from PostgreSQL, supplies ledger evidence and authoritative purchase date, and marks the requester amount as a claim. Contradicted amounts deterministically reject.
- **Verification:** API Vitest 20/20, API typecheck passed, decision-engine Vitest 29/29, workspace production build completed. Authenticated browser fixture verification has not been run.

---

## Entry 027 â€” Live Decision Activity and Simulation Label

- **Date:** 2026-12-20
- **Request:** Show decision stages in sequence after Enter rather than displaying all activity only with the result; explain the simulation marker.
- **Implemented:** The conversation endpoint returns `202` and a registered run ID before evaluation. The assistant opens its authenticated SSE stream for that run, renders only real server-published milestones, and refetches the final persisted message on completion. The decision label now explicitly says `Simulation · no payment sent`.
- **Verified:** API/web typecheck passed; UI build passed; API tests 20/20 and web tests 6/6 passed. Live Clerk-browser SSE verification remains pending.

---

## Entry 028 â€” SSE Disconnect and Workspace Usability Follow-up

- **Date:** 2026-12-20
- **Observed:** The activity client reported a disconnect; the chat composer was too small for multi-line requests; landing workspace controls bypassed explicit sign-in; Advanced Controls did not show user/sign-out details.
- **Implemented:** Fastify now hijacks the SSE response so the subscription stays open. The composer auto-resizes. Landing workspace entry routes through Clerk sign-in. Advanced Controls has a signed-in user/logout footer.
- **Verification:** API/web typecheck passed, API Vitest 20/20, web Vitest 6/6. Live browser SSE validation is pending after service restart.

---

## Entry 029 â€” SSE CORS Header Repair

- **Date:** 2026-12-20
- **Observed:** Browser blocked `GET /api/v1/runs/:runId/events` with a CORS error.
- **Root cause:** The endpoint correctly passed CORS preflight, but `reply.hijack()` bypassed Fastify's normal hook that writes CORS headers on the actual SSE response.
- **Implemented:** The stream response now copies `Access-Control-Allow-Origin` and credentials headers only when the browser origin is in the configured allowlist.
- **Verification:** Local `OPTIONS` preflight from `http://localhost:3000` returned `204` with expected headers; API typecheck and 20/20 API tests passed. Browser stream verification is pending API restart.

---

## Entry 030 â€” Settled Decision Timeline State

- **Date:** 2026-12-20
- **Observed:** Completed decision timelines continued to show rotating indicators for earlier event rows.
- **Implemented:** The renderer now derives a settled display state for earlier in-progress milestones once a real terminal event is present. It does not add or fabricate completion events.
- **Verification:** Web typecheck and web Vitest 6/6 passed.

---

## Entry 031 â€” Judge Input Specification and Bulk Evaluation

- **Date:** 2026-12-20
- **Request:** Give judges an exact self-contained input specification, examples, deterministic AI dataset-generation prompt, and authenticated bulk evaluation workspace without changing the public organizer endpoint.
- **Implemented:** Added `docs/hackathon` guides, `examples/judge` datasets (1/2/10/100 cases), shared Zod bulk contracts, a Redis-compatible single-job queue, shared public/bulk evaluator mapper, and `/developer/judge` prompt-builder/editor/results UI. The starfield responds to queue activity and honors the existing reduced-motion behavior.
- **Actual verification:** contracts/cache builds passed; API/web typechecks passed; API Vitest 21/21; web Vitest 6/6; docs check passed; all sample files validated and engine-executed with matching expected outcomes.
- **Limitation:** Queue state is cached for 24 hours and runner execution is process-resident, so a deployment restart does not resume an in-flight job. Clerk and Redis browser smoke remain pending.
