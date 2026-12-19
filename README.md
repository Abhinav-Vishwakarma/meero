# Meero

**M**ulti-source **E**vidence **E**valuation and **R**isk **O**rchestration

> **Verify before you act.**

Meero is a universal AI Decision Firewall for organizations, employees, managers, and autonomous AI agents. It evaluates requests against authoritative policies and multi-source evidence using deterministic rules before any sensitive action is approved or executed.

> **Repository Status:** Engineering Foundation & Governance Phase (Phase 0). No business application features have been implemented yet. See [`docs/tracking/CURRENT_STATE.md`](docs/tracking/CURRENT_STATE.md) and [`docs/tracking/PROJECT_TRACKER.md`](docs/tracking/PROJECT_TRACKER.md).

## Finalized Technology Stack

| Layer | Technology |
|---|---|
| Monorepo | pnpm + Turborepo |
| Frontend | Next.js (TypeScript strict), Tailwind CSS, shadcn/ui, Vercel AI SDK + AI Elements, TanStack Query, Zustand, TanStack Table, React Hook Form + Zod, Recharts, React Flow, Motion, Fumadocs |
| Backend | Fastify (TypeScript strict), REST + Server-Sent Events (SSE), Zod, `@fastify/swagger` + `@fastify/swagger-ui`, Pino, Vercel AI SDK |
| AI Providers | Google Gemini (primary) + Groq (fallback) behind a provider-agnostic model gateway |
| Identity & Auth | Clerk (authentication & org identity) + Meero scoped RBAC/authorization |
| Data & Storage | Neon PostgreSQL + Drizzle ORM, Upstash Redis, Blomp S3-compatible storage (path-style) |
| Observability & Testing | Langfuse, Vitest, axe-core (`jsdom`), manual smoke testing |
| Hosting & CI/CD | AWS Amplify Hosting (web), Railway (API), GitHub Actions |

## Documentation Map

- **Agent Governance:** [`AGENTS.md`](AGENTS.md) · `.cursor/rules/` · `.agents/skills/`
- **Architecture:** [`docs/architecture/`](docs/architecture/SYSTEM_ARCHITECTURE.md)
- **Security & Permissions:** [`docs/security/`](docs/security/SECURITY_RULES.md)
- **Brand & Design System:** [`docs/design/`](docs/design/BRAND_GUIDELINES.md)
- **Engineering Standards:** [`docs/engineering/`](docs/engineering/CODING_STANDARDS.md)
- **Product & Hackathon Scope:** [`docs/product/`](docs/product/PRODUCT_REQUIREMENTS.md)
- **Project Tracking:** [`docs/tracking/PROJECT_TRACKER.md`](docs/tracking/PROJECT_TRACKER.md)
- **ADRs:** [`docs/adr/README.md`](docs/adr/README.md)
- **AI Development Log:** [`PROMPTS.md`](PROMPTS.md)

## Quick Start (Local Development)

```bash
# 1. Install dependencies
pnpm install

# 2. Copy env template (never commit real .env)
cp .env.example .env

# 3. Start local PostgreSQL 16 + Redis 7
pnpm run infra:up

# 4. Run additive Drizzle migration & fictional demo seed
pnpm run db:migrate
pnpm run db:seed

# 5. Start API (http://localhost:3001) and Web (http://localhost:3000)
pnpm run dev:api
pnpm run dev:web
```

- **Public Docs (Web):** `http://localhost:3000/docs`
- **Demo Workspace (Fictional):** `http://localhost:3000/demo`
- **Swagger OpenAPI UI (API, dev/test):** `http://localhost:3001/docs`
- **Health Probes:** `http://localhost:3001/health/live` · `/health/ready`

## Example API Request (`POST /api/v1/decisions/evaluate`)

```bash
curl -X POST http://localhost:3001/api/v1/decisions/evaluate \
  -H "Authorization: Bearer <clerk-jwt>" \
  -H "Content-Type: application/json" \
  -d '{
    "requestId": "11111111-1111-4111-8111-111111111111",
    "organizationId": "22222222-2222-4222-8222-222222222222",
    "category": "expense",
    "actionType": "reimburse_expense",
    "targetResource": "emp-demo-01",
    "money": { "amountMinor": 25000, "currencyCode": "USD" },
    "requesterMessage": "Client workshop supplies with verified receipt."
  }'
```

## Hackathon Submission Checklist

- **Repository:** Cloneable public repo (`https://github.com/Abhinav-Vishwakarma/meero.git`)
- **Live Web URL:** _Pending AWS Amplify deployment_
- **Live API URL:** _Pending Railway deployment_
- **Deployed Commit Reference:** _Updated upon first authorized release push_
- **AI Development Log:** [`PROMPTS.md`](PROMPTS.md)
- **Fictional Demo Data Only:** All seeded records belong to `meero-demo` (`is_demo = true`); actions are simulated.

## Quick Start for Contributors & Agents

1. Read [`AGENTS.md`](AGENTS.md).
2. Read [`docs/tracking/CURRENT_STATE.md`](docs/tracking/CURRENT_STATE.md) and claim a task in [`docs/tracking/PROJECT_TRACKER.md`](docs/tracking/PROJECT_TRACKER.md).
3. Consult the relevant authoritative docs under `docs/` and load the matching skill in `.agents/skills/`.
4. Follow phase-based development and Conventional Commits (`chore(repo): ...`, `feat(engine): ...`).

## Brand Assets

Reusable SVG brand assets live in [`assets/brand/`](assets/brand/):

- `meero-logo-mark.svg` — geometric `M` monogram with cyan → indigo → violet gradient
- `meero-logo-dark.svg` / `meero-logo-light.svg` — full horizontal logo variants
- `meero-logo-animated.svg` — subtle animated loading logo (respects `prefers-reduced-motion`)
- `favicon.svg` — icon mark for browsers and app manifests
