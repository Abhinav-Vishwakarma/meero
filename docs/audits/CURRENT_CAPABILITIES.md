# MEERO — Current Capabilities & Functional Status Audit

**Audit Date:** 2026-12-19  
**Mode:** Read-only repository & evidence audit (no implementation code modified).  
**Authoritative Task Register:** [`docs/tracking/PROJECT_TRACKER.md`](../tracking/PROJECT_TRACKER.md) (audit labels below do not replace tracker statuses).

## Audit Classification Legend

| Label | Definition |
|---|---|
| `WORKING` | Verified through actual runtime execution against live services. |
| `IMPLEMENTED_UNVERIFIED` | Code exists and passes typecheck/build/unit tests, but has not been runtime-verified in a live browser or external service. |
| `PARTIAL` | Core path exists, but part of the full end-to-end workflow is incomplete. |
| `MOCK_ONLY` | Uses fictional fixtures or simulated actions rather than real external side effects. |
| `BROKEN` | Implemented but known to fail during execution. |
| `MISSING` | Not implemented in the repository. |
| `BLOCKED` | Waiting on an external specification, credential, or legal review. |

---

## 1. Executive Summary

Meero is a modular **pnpm + Turborepo** monorepo with **14 workspace packages**, a **28-table PostgreSQL schema** (Drizzle ORM), **Redis 7** caching/readiness, **Blomp S3** path-style private object storage, **Gemini/Groq** multi-model routing + live **Gemini Decision 2** (`gemini-decision-2`), a pure deterministic **decision engine**, a **Fastify v5** API with Swagger UI, and **40 Next.js 15 App Router routes**.

**Latest verified runtime & build evidence:**
- Monorepo checks passed: `check:boundaries` (`14` packages, `0` cycles), `check:docs` (`303` files, `0` legacy refs), `typecheck` (`26/26`), `lint` (`0` errors, `0` warnings), `test` (`14/14` packages), `build` (`14/14` packages, Next.js `40/40` pages).
- Live E2E API verification (`scripts/verify-e2e-live.mjs`) **PASSED 11/11 checks** against running Docker PostgreSQL 16 (`db: ok`), Redis 7 (`cache: ok`), Blomp S3 (`storageDriver: blomp`), and live `gemini-decision-2`.
- Live AI smoke checks passed: `scripts/smoke-decisions-live.mjs` (`HTTP 200`, `402ms`, `0` output tokens), `scripts/smoke-hybrid-live.mjs` (`PASS`, `764ms`), `scripts/smoke-models.mjs` (`5/5` active models `HTTP 200`).
- **Not yet runtime-verified in a live browser:** Interactive clicks/forms/charts/React Flow canvas across all 40 Next.js routes, production Clerk hosted login flow, and cloud deployments (AWS Amplify Hosting / Railway).

---

## 2. Application Overview & Stack

| Layer | Technology / Package | Path |
|---|---|---|
| Monorepo | pnpm 10 + Turborepo + TypeScript strict + ESLint | `package.json`, `turbo.json`, `tsconfig.base.json` |
| Shared Contracts & Config | Zod (`@meero/contracts`, `@meero/config`) | `packages/contracts/`, `packages/config/` |
| Database | PostgreSQL 16 (local Docker / Neon) + Drizzle ORM (28 tables) | `packages/database/` |
| Cache | Redis 7 (local Docker `ioredis` / Upstash) | `packages/cache/` |
| Storage & Parsing | Blomp S3 (path-style) + `local-dev` fallback + `pdf-parse` + `mammoth` | `packages/storage/`, `apps/api/src/lib/` |
| AuthN & AuthZ | Clerk JWT verifier + SHA-256 API keys + pure `resource:action:scope` RBAC/SoD | `packages/identity/`, `packages/authorization/` |
| AI & Decision Engine | Gemini 3.5/3.1 Flash Lite, Groq (`gpt-oss-120b`, `qwen3.8-27b`, `gpt-oss-20b`), `gemini-decision-2`, Prompt Guard, pure deterministic engine | `packages/model-gateway/`, `packages/decision-engine/` |
| Streaming & Observability | `RunEventHub` (SSE replay/dedupe/cancel), Pino redaction, `MetricsCollector` | `packages/events/`, `packages/observability/` |
| API | Fastify v5 + `@fastify/swagger` + `@fastify/swagger-ui` + `@fastify/multipart` | `apps/api/` |
| Frontend | Next.js 15 + Tailwind v4 + Geist + `@meero/ui` + TanStack Query + TanStack Table v8 + Zustand + Recharts + React Flow + Motion + Lucide | `apps/web/`, `packages/ui/` |
| Testing | Vitest + `axe-core` (`jsdom`) + WCAG AA contrast tests (**Playwright excluded**) | `packages/*/src/*.test.*`, `apps/*/src/*.test.*` |

---

## 3. Feature Coverage Matrix

| Feature | Classification | Key Source Paths | Verification Method & Actual Result |
|---|---|---|---|
| **Health & Readiness (`/health/live`, `/health/ready`)** | `WORKING` | `apps/api/src/routes/health.ts`, `apps/api/src/server.ts` | Live `verify-e2e-live.mjs`: `HTTP 200` (`db: "ok"`, `cache: "ok"`). |
| **AuthN Guard & Demo Isolation (`401` / `403`)** | `WORKING` | `apps/api/src/plugins/auth.ts` | Live `verify-e2e-live.mjs`: unauth `/api/v1/policies` → `401`; demo→`/api/v1/platform/overview` → `403`. |
| **Clerk Hosted Sign-In / Sign-Up UI** | `PARTIAL` | `apps/web/src/app/sign-in/page.tsx`, `apps/web/src/app/sign-up/page.tsx` | Bridges to Demo Workspace / onboarding; live Clerk `<SignIn />` hosted flow not wired yet. |
| **Company Document Upload & Parsing (PDF/DOCX/TXT/MD/CSV)** | `WORKING` | `apps/api/src/routes/documents.ts`, `apps/api/src/lib/document-parser.ts` | Live `verify-e2e-live.mjs`: multipart upload `201` (`storageDriver: "blomp"`, `status: "pending_review"`). |
| **Company Document Approve / Archive / Retry / Download** | `WORKING` (approve) / `IMPLEMENTED_UNVERIFIED` (archive/retry/download) | `apps/api/src/routes/documents.ts`, `apps/web/src/app/documents/page.tsx` | Live `verify-e2e-live.mjs` verified approve (`200`); archive/retry/download built & typechecked, not browser-verified. |
| **Policy Create, Version, Publish, Retire, Test, AI Draft** | `WORKING` (create/publish) / `IMPLEMENTED_UNVERIFIED` (UI editor/AI draft) | `apps/api/src/routes/policies.ts`, `apps/web/src/app/policies/**` | Live `verify-e2e-live.mjs` verified create (`201`) + publish (`200`). UI editor/test/AI draft built & typechecked. |
| **Evidence Upload, Verify, Reject, Manual Entry, Download** | `WORKING` (upload/verify) / `IMPLEMENTED_UNVERIFIED` (UI/manual/reject/download) | `apps/api/src/routes/evidence.ts`, `apps/web/src/app/evidence/page.tsx` | Live `verify-e2e-live.mjs` verified multipart upload (`201`) + verify (`200`). |
| **Conversations & AI Assistant (`POST /api/v1/conversations/:id/messages`)** | `WORKING` (API) / `IMPLEMENTED_UNVERIFIED` (browser UI) | `apps/api/src/routes/conversations.ts`, `apps/web/src/components/live-assistant.tsx` | Live `verify-e2e-live.mjs`: create conversation → eval without receipt → `request_info`. |
| **Requests & Missing-Info Resubmit / Withdraw** | `WORKING` (resubmit) / `IMPLEMENTED_UNVERIFIED` (withdraw/UI) | `apps/api/src/routes/requests.ts`, `apps/web/src/app/requests/**` | Live `verify-e2e-live.mjs`: resubmit with verified receipt → `approve`. |
| **Decisions Inbox & Immutable Detail** | `IMPLEMENTED_UNVERIFIED` | `apps/api/src/routes/requests.ts`, `apps/web/src/app/decisions/**` | Backed by real `decisions` table; Next.js build passed; manual browser check pending. |
| **Human Approval Queue (SoD & Minor-Unit Limits)** | `IMPLEMENTED_UNVERIFIED` | `apps/api/src/routes/approvals.ts`, `apps/web/src/app/approvals/page.tsx` | Route + UI built; unit-tested in `@meero/authorization`; manual browser check pending. |
| **Exception Register (Create / Approve / Revoke)** | `IMPLEMENTED_UNVERIFIED` | `apps/api/src/routes/exceptions.ts`, `apps/web/src/app/exceptions/page.tsx` | Route + UI built & typechecked; manual browser check pending. |
| **Workflow Automation (React Flow + Simulate)** | `MOCK_ONLY` (simulated execution) / `IMPLEMENTED_UNVERIFIED` (UI) | `apps/api/src/routes/workflows.ts`, `apps/web/src/app/workflows/page.tsx` | Persisted in PG; execution is simulated under `HACKATHON_SIMULATION_ONLY=true`. |
| **Simulation Lab (Paired-Case Comparison)** | `WORKING` | `apps/api/src/routes/simulations.ts`, `apps/web/src/app/simulations/page.tsx` | Live `verify-e2e-live.mjs`: paired-case returned `request_info` → `approve` diff. |
| **Dashboard Overview & Analytics (Recharts)** | `WORKING` (API) / `IMPLEMENTED_UNVERIFIED` (charts UI) | `apps/api/src/routes/analytics.ts`, `apps/web/src/app/overview/page.tsx`, `apps/web/src/app/analytics/page.tsx` | Live `verify-e2e-live.mjs`: real DB aggregates (`requests=3`). |
| **Model Usage & 5-Model Routing Telemetry** | `WORKING` (live model APIs) / `IMPLEMENTED_UNVERIFIED` (UI) | `packages/model-gateway/`, `apps/web/src/app/model-usage/page.tsx` | Live `smoke-models.mjs` (`5/5` HTTP 200) & `smoke-decisions-live.mjs` (`HTTP 200`). |
| **Audit Log & CSV Export** | `WORKING` (API) / `IMPLEMENTED_UNVERIFIED` (CSV UI) | `apps/api/src/routes/audit.ts`, `apps/web/src/app/audit/page.tsx` | Live `verify-e2e-live.mjs`: `audit events=9`. |
| **Organizations, Departments, Members, Roles & Invites** | `IMPLEMENTED_UNVERIFIED` | `apps/api/src/routes/organizations.ts`, `apps/web/src/app/members/page.tsx`, `apps/web/src/app/onboarding/page.tsx` | Full API & UI built; invite accept page `/invitations/[token]` not yet added. |
| **AI Agents (Service Accounts), API Keys & Webhooks** | `IMPLEMENTED_UNVERIFIED` | `apps/api/src/routes/developer.ts`, `apps/web/src/app/agents/page.tsx`, `apps/web/src/app/developer/page.tsx` | SHA-256 hashed at rest; webhook delivery simulated. |
| **Notifications & Settings** | `IMPLEMENTED_UNVERIFIED` | `apps/api/src/routes/notifications.ts`, `apps/web/src/app/notifications/page.tsx`, `apps/web/src/app/settings/page.tsx` | DB-backed; build passed. |
| **Public Landing Page, Demo & Searchable Docs** | `IMPLEMENTED_UNVERIFIED` | `apps/web/src/app/page.tsx`, `apps/web/src/app/demo/page.tsx`, `apps/web/src/app/docs/[[...slug]]/page.tsx` | Built cleanly (`40/40` pages); manual browser visual check pending. |
| **Privacy Policy & Terms Pages** | `PARTIAL` | `apps/web/src/app/privacy/page.tsx`, `apps/web/src/app/terms/page.tsx` | Explicit draft text pending legal review. |
| **Isolated Hackathon Organizer Evaluation Route (`MEERO-005`)** | `BLOCKED` | `docs/tracking/ISSUE_REGISTER.md` (`ISS-001`) | Waiting on organizer API specification. |
| **Organization Invitation Acceptance Page (`/invitations/[token]`)** | `MISSING` | Backend endpoint exists (`POST /api/v1/invitations/:token/accept`) | Frontend page not yet created. |
| **Live Cloud Deployment (Amplify / Railway / Neon / Upstash)** | `BLOCKED` | `amplify.yml`, `apps/api/railway.json` | Configs ready; awaiting user release authorization & cloud credentials. |

---

## 4. Role-Based Capability Matrix

Navigation is driven centrally by `apps/web/src/lib/navigation-registry.ts` (UX hints only; backend `enforcePermission` in `apps/api/src/plugins/auth.ts` is authoritative).

| Role | Primary Permissions | Accessible Workspace Areas |
|---|---|---|
| `employee` | `policy:read`, `request:create/read`, `evidence:upload/read`, `simulation:execute` | Overview, Assistant, Conversations, Requests, Decisions, Evidence, Notifications, Simulations, Settings, Docs |
| `reviewer` | Above + `request:review`, `evidence:verify` | Adds Approval Inbox, Evidence verification actions |
| `policy_manager` | `policy:read/create/update/publish/retire`, `audit:read`, `simulation:execute` | Adds Company Documents, Policies editor/publish, Exceptions, Workflows, Audit |
| `dept_manager` | `request:review`, `evidence:verify`, `exception:approve`, `audit:read` | Overview, Team Requests, Approvals, Exceptions, Policies, Audit |
| `auditor` | `policy:read`, `request:read`, `evidence:read`, `audit:read` | Read-only Overview, Decisions, Policies, Analytics, Audit Logs, Model Usage |
| `developer` | `agent:manage`, `integration:manage`, `audit:read`, `simulation:execute` | Adds AI Agents, Developer Console (API keys, webhooks, Swagger), Model Usage |
| `org_owner` / `org_admin` | Full tenant permissions | All workspace, governance, insights, and Members & Roles admin pages |
| `demo_superuser` | All tenant demo permissions (**never** `platform_super_admin`) | Isolated `meero-demo` workspace only (`403` on `/api/v1/platform/overview`) |
| `service_account` | API-key scoped (`mrk_...`) | Programmatic API access only |
| `platform_super_admin` | `organization:manage` (metadata only) | `/platform` health & org list (no private tenant documents) |

---

## 5. AI & Document Processing Capabilities

- **Generative Priority Chain (`packages/model-gateway/`):** `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` → `openai/gpt-oss-120b` → `qwen/qwen3.8-27b` → `openai/gpt-oss-20b`. Live verified (`HTTP 200` on all 5 via `scripts/smoke-models.mjs`).
- **Gemini Decision 2 (`gemini-decision-2`):** Official keyed `questions`/`answers` REST schema (`noul`, `choice`, `score`, `0` output tokens). Live verified (`HTTP 200`, `402ms`) and hybrid-verified (`764ms`).
- **Deterministic Policy Engine (`packages/decision-engine/`):** Final authority for `approve`, `reject`, `request_info`, and `escalate` using exact integer minor-unit math.
- **Document Parsing (`apps/api/src/lib/document-parser.ts`):** Supports `.txt`, `.md`, `.csv`, `.json`, `.pdf` (`pdf-parse`), `.docx` (`mammoth`). Treated as untrusted data; human approval required before policy publication.
- **Blomp S3 Storage:** Verified live (`storageDriver: "blomp"`) with non-production `local-dev` fallback explicitly tagged when unreachable.
- **External Actions:** Strictly simulated (`HACKATHON_SIMULATION_ONLY=true`).

---

## 6. Security & Deployment Gaps

- **Working controls:** Deny-by-default auth (`401`), tenant-scoped Drizzle queries (`organizationId`), demo isolation (`403` on platform admin), SHA-256 hashed API keys/invites, magic-byte/MIME/size validation, Pino secret redaction, immutable `decisions` & `audit_events`.
- **Gaps to address before production launch:**
  1. Replace demo-bridge `/sign-in` and `/sign-up` with live Clerk UI components + production domain.
  2. Add `/invitations/[token]` frontend page to consume existing `POST /api/v1/invitations/:token/accept`.
  3. Complete manual browser smoke test across all 40 pages (charts, React Flow drag/zoom, file dropzone, mobile drawer).
  4. Legal review for `/privacy` and `/terms`.
  5. Provision cloud environments (Amplify, Railway, Neon, Upstash) and confirm organizer API spec (`ISS-001` / `MEERO-005`).

---

## 7. Recommended Priorities

- **P0:** Run manual browser smoke check on `http://localhost:3000` (with `pnpm run dev:api` + `pnpm run dev:web`); confirm `ISS-001` for `MEERO-005`; wire live Clerk hosted sign-in/up.
- **P1:** Add `/invitations/[token]` page; add automated integration tests for approvals SoD and cross-tenant `403` across all new route groups; deploy staging to Railway + Amplify.
- **P2:** Add real OCR/multimodal extraction for scanned image documents, real webhook delivery worker (post-simulation mode), and expanded analytics filters.
