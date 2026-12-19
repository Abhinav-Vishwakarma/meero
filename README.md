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
| Observability & Testing | Langfuse, Vitest, Playwright |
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
