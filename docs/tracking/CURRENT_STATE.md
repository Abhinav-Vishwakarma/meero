# Current State — Meero

- **Last Updated:** 2026-12-20
- **Current Phase:** Final hackathon sprint in review (`MEERO-030`). Challenge tests, current-policy resolution, safe attachment claims, and Railway root deployment configuration are implemented; live browser/cloud verification remains.
- **Judge bulk evaluation (`MEERO-031`):** Public docs now include a repository-derived judge guide; `/developer/judge` is a server-authorized bulk workspace. It validates 1-100 self-contained cases and queues them in the configured Redis-compatible cache with an atomic single-job lock and three-second dispatch spacing. Expected metadata is never passed to the evaluator. Browser/Redis deployment verification remains pending.
- **Railway:** Root `railway.json` now supplies Railpack's API build/start commands; `pnpm --filter @meero/api... build` passed locally.
- **Latest verification (2026-12-20):** API typecheck passed; API Vitest 17/17; decision-engine Vitest 28/28 (including 16 challenge scenarios); production workspace build completed successfully.
- **P0 refund workflow repair:** Natural-language evaluation requests now bypass general-chat refusal, resolve exact verified tenant transaction/customer records, and invoke the deterministic engine. API tests are now 20/20 and decision-engine tests 29/29. Browser verification is still pending.
- **Live activity repair:** Decision requests now return `202` with a registered `runId`; the assistant subscribes to authenticated SSE milestones and refreshes the final persisted decision at a terminal event. The safety label is explicit: “Simulation · no payment sent.”
- **UI follow-up:** SSE replies are now hijacked by Fastify so the stream stays open; the composer auto-resizes for readable multi-line input; landing workspace actions route through sign-in; Advanced Controls now displays the Clerk identity and sign-out action.
- **SSE CORS follow-up:** The hijacked event response now explicitly returns CORS headers only for configured origins. `OPTIONS` for `http://localhost:3000` was verified as `204` with the expected allow-origin, credentials, methods, and headers; API typecheck and tests remain passing.
- **Timeline state fix:** Once a real terminal run event is persisted, earlier in-progress milestones render as settled checks rather than remaining spinners. Web typecheck and tests passed.
- **Active Branch:** `main` (no commits yet)
- **Authoritative Task Statuses:** See [`PROJECT_TRACKER.md`](PROJECT_TRACKER.md).
- **Workspace Packages (14):** `config`, `contracts`, `database` (28 tables migrated + seeded), `cache` (Redis 7 verified live), `identity`, `authorization`, `storage` (Blomp S3 verified live + non-prod local-dev fallback), `model-gateway` (Gemini/Groq 5-model router + live `gemini-decision-2`), `decision-engine`, `observability`, `events`, `ui`, `apps/api` (15+ modular route groups), `apps/web` (40 Next.js routes).
- **Live Runtime Status:** Verified end-to-end against local Docker PostgreSQL 16 (`db: ok`), Redis 7 (`cache: ok`), Blomp S3 (`driver=blomp`), and live Gemini Decision 2 (`scripts/verify-e2e-live.mjs` — all 11 checks PASSED).
- **Testing & Accessibility:** Vitest across all 14 packages + `axe-core` (`jsdom`) + WCAG AA contrast tests. Playwright permanently excluded.
- **Public Documentation:** Searchable Meero docs at `apps/web` `/docs/*` (+ `/api/docs-search`); Swagger UI at `apps/api` `/docs` (prod-gated).
- **Pending External Actions:** Live cloud provisioning (Amplify, Railway, Neon, Upstash), legal review of draft Privacy/Terms pages, and organizer API spec (`ISS-001` for `MEERO-005`).
- **Simulation Mode:** All external actions remain simulated (`HACKATHON_SIMULATION_ONLY=true`).
