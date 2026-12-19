# Hackathon Scope & Prioritization

P0 reliability and scoring **always** take precedence over P1 and P2 features.

## P0 — Mandatory (Ship First)
- Isolated **deception-challenge evaluation API** matching organizer's exact input/output contract (no unrequested auth, no extra response fields).
- Accurate deterministic **decision engine** supporting `approve`, `reject`, `request_info`, `escalate`.
- Policy & multi-source evidence evaluation (missing info ≠ rejection; equal-authority conflict → `escalate`; persuasive tone ≠ bypass or blind rejection).
- Strict Zod output validation + Gemini primary / Groq fallback model gateway.
- Paired-case and adversarial evaluation suite (`packages/evaluation`).
- Isolated `/demo` workspace (fictional data, simulated actions only).
- Employee conversational interface (`/assistant`) built on Vercel AI Elements.
- Evidence upload (Blomp S3 adapter with security checks).
- Real-time SSE agent activity streaming (truthful events, no fake progress).
- Explainable decision cards with pinned policy & evidence versions.
- Public **Fumadocs** guide + **Swagger** OpenAPI reference.
- Production deployment (AWS Amplify Hosting + Railway + Neon + Upstash) & genuine `PROMPTS.md`.

## P1 — Differentiation (After P0 Is Verified)
- Policy management & editor (`/policies`, `/policies/[id]/edit`).
- Demo role switching.
- Approval inbox (`/approvals`) & Decision history (`/decisions`).
- Simulation lab (`/simulations`).
- Audit timeline (`/audit`) & basic management dashboard / analytics (`/analytics`).
- Exception register (`/exceptions`).
- User preferences (`/settings/preferences`).

## P2 — Future Product Development (Post-Hackathon)
- External integrations & automated evidence synchronization (`/admin/integrations`, `/evidence/sources`).
- Advanced React Flow workflow builder.
- Enterprise analytics & complex org administration (`/admin/organization`, `/admin/users`).
- Advanced AI agent management & developer console (`/admin/agents`, `/developer`).

## Critical Reminder
Verify the exact hackathon organizer endpoint URL, HTTP method, request fields, and response fields **before** building the evaluation route in Phase 2.
