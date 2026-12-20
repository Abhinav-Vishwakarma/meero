# Current State — Meero

- **Last Updated:** 2026-12-20
- **Current Phase:** Critical audit repairs in progress (`MEERO-030`); shared policy authority and safe attachment extraction landed, with SSE/outbox/runtime work remaining.
- **Railway:** Root `railway.json` now supplies Railpack's API build/start commands; `pnpm --filter @meero/api... build` passed locally.
- **Active Branch:** `main` (no commits yet)
- **Authoritative Task Statuses:** See [`PROJECT_TRACKER.md`](PROJECT_TRACKER.md).
- **Workspace Packages (14):** `config`, `contracts`, `database` (28 tables migrated + seeded), `cache` (Redis 7 verified live), `identity`, `authorization`, `storage` (Blomp S3 verified live + non-prod local-dev fallback), `model-gateway` (Gemini/Groq 5-model router + live `gemini-decision-2`), `decision-engine`, `observability`, `events`, `ui`, `apps/api` (15+ modular route groups), `apps/web` (40 Next.js routes).
- **Live Runtime Status:** Verified end-to-end against local Docker PostgreSQL 16 (`db: ok`), Redis 7 (`cache: ok`), Blomp S3 (`driver=blomp`), and live Gemini Decision 2 (`scripts/verify-e2e-live.mjs` — all 11 checks PASSED).
- **Testing & Accessibility:** Vitest across all 14 packages + `axe-core` (`jsdom`) + WCAG AA contrast tests. Playwright permanently excluded.
- **Public Documentation:** Searchable Meero docs at `apps/web` `/docs/*` (+ `/api/docs-search`); Swagger UI at `apps/api` `/docs` (prod-gated).
- **Pending External Actions:** Live cloud provisioning (Amplify, Railway, Neon, Upstash), legal review of draft Privacy/Terms pages, and organizer API spec (`ISS-001` for `MEERO-005`).
- **Simulation Mode:** All external actions remain simulated (`HACKATHON_SIMULATION_ONLY=true`).
