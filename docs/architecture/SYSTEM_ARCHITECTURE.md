# System Architecture

**Meero** (**M**ulti-source **E**vidence **E**valuation and **R**isk **O**rchestration) — *"Verify before you act."*

## 1. Architectural Style

Meero starts as a **modular monolith** inside a **pnpm + Turborepo** monorepo. This avoids premature microservice overhead while enforcing strict package-level module boundaries so individual engines can be extracted later if scale or compliance requires it.

```mermaid
flowchart TB
  subgraph Clients["Clients & Consumers"]
    Web["apps/web (Next.js, AI Elements, TanStack Query, Zustand, Fumadocs)"]
    Eval["Hackathon Evaluator / External Agents"]
  end

  subgraph API["apps/api (Fastify + TypeScript + Swagger)"]
    Routes["Thin REST & SSE Route Handlers"]
    MW["AuthN, AuthZ, Tenant, Validation, Rate-Limit Middleware"]
    DocsUI["@fastify/swagger + @fastify/swagger-ui"]
  end

  subgraph Core["Domain & Platform Packages"]
    Contracts["packages/contracts (Zod schemas)"]
    Decision["agent-core / decision-engine / policy-engine / evidence-engine / risk-engine / approval-engine / action-simulator"]
    Identity["identity / authorization / organizations"]
    Gateway["model-gateway (Gemini primary, Groq fallback)"]
    Infra["database (Drizzle) / cache (Redis) / storage (Blomp S3) / events / observability (Pino, Langfuse)"]
  end

  subgraph External["External Services"]
    Clerk["Clerk (Identity & Org)"]
    Neon["Neon PostgreSQL"]
    Redis["Upstash Redis"]
    Blomp["Blomp S3 Storage"]
    Gemini["Google Gemini API"]
    Groq["Groq API"]
  end

  Web --> Routes
  Eval --> Routes
  Routes --> MW --> Decision
  MW --> Identity
  Decision --> Gateway
  Decision --> Infra
  Identity --> Clerk
  Gateway --> Gemini
  Gateway --> Groq
  Infra --> Neon
  Infra --> Redis
  Infra --> Blomp
```

## 2. Finalized Technology Stack

| Layer | Technology | Role |
|---|---|---|
| Monorepo | pnpm + Turborepo | Workspace management, cached task pipelines |
| Frontend | Next.js (App Router, TS strict), Tailwind CSS, shadcn/ui | Web application & shells |
| Conversational UI | Vercel AI SDK + Vercel AI Elements | Component-first chat, streaming, evidence/decision cards |
| Docs Website | Fumadocs | Public, searchable user & API integration docs (separate from internal `docs/`) |
| State & Data | TanStack Query, Zustand, React Hook Form + Zod, URL params | Strict separation of server/client/form/URL state |
| Visualization & Motion | TanStack Table, Recharts, React Flow, Motion, Lucide React | Tables, analytics, workflow graphs, purposeful animations |
| Backend | Fastify (TS strict), REST, SSE | Thin HTTP/SSE server & hackathon endpoint |
| Contracts & Docs | Zod, `@fastify/swagger`, `@fastify/swagger-ui` | Runtime validation & OpenAPI interactive reference |
| Logging & Tracing | Pino, Langfuse | Structured backend logs & redacted AI observability |
| AI Providers | Vercel AI SDK → Google Gemini (primary), Groq (fallback) | Provider-agnostic structured generation & streaming |
| Auth | Clerk + Meero scoped RBAC | Authentication/org identity + app-owned authorization |
| Database | Neon PostgreSQL + Drizzle ORM | Primary source of truth, tenant-scoped, versioned |
| Cache & Limits | Upstash Redis | Ephemeral caching, rate limiting, short-lived locks |
| Object Storage | Blomp (S3-compatible, path-style) | Private tenant-scoped evidence & artifact storage |
| Testing | Vitest, `axe-core` (`jsdom`), manual smoke tests | Unit, policy, adversarial, integration, API contract, and accessibility tests |
| Deployment & CI/CD | AWS Amplify Hosting (web), Railway (API), GitHub Actions | Automated checks and deployments |

## 3. Core Architectural Invariants

1. **Modular monolith first:** No microservices until a demonstrated bottleneck justifies extraction.
2. **Deterministic authority:** The LLM extracts structure and explains outcomes; deterministic policy/authorization code makes binding decisions.
3. **Fail closed:** Ambiguous permissions, validation failures, or unauthorized tool calls fail closed.
4. **Single source of truth:** Neon PostgreSQL is authoritative for decisions, policies, evidence metadata, permissions, and audits. Redis is ephemeral only.
5. **Simulated actions for hackathon:** All side-effecting actions run through `action-simulator` during the hackathon phase.
6. **Isolated evaluation API:** The hackathon deception-challenge endpoint stays decoupled from Clerk session requirements, unrelated queues, and extra response fields.
7. **Public vs. internal docs separation:** Fumadocs serves public product/API documentation; confidential threat models, internal governance, and registers remain in `docs/`.

## 4. Target Repository Layout (Created Incrementally in Phase 1+)

Do **not** create empty packages solely to match a tree. Introduce packages only as the owning phase needs them.

```text
apps/
  web/        # Next.js app + Fumadocs public documentation
  api/        # Fastify REST/SSE API + Swagger UI
packages/
  contracts/        # Shared Zod schemas, enums, DTOs, SSE event types
  config/           # Shared tsconfig, eslint, prettier, env helpers
  database/         # Drizzle schemas, migrations, tenant-scoped repositories
  identity/         # Clerk adapter, actor/agent identity normalization
  authorization/    # resource:action:scope policy evaluator, approval limits, SoD
  organizations/    # Orgs, departments, memberships, isolated demo org
  conversations/    # Chat threads, typed message parts, persistence
  model-gateway/    # Vercel AI SDK wrapper: Gemini primary, Groq fallback, budgets
  agent-core/       # Orchestration pipeline, budgets, runtime event emission
  policy-engine/    # Versioned policy resolution & deterministic rule evaluation
  evidence-engine/  # Evidence ingestion, authority resolution, claim verification
  risk-engine/      # Risk signals, conflict detection, missing-info handling
  decision-engine/  # Final decision validation (approve|reject|request_info|escalate)
  approval-engine/  # Human approval workflows, delegations, separation of duties
  action-simulator/ # Safe simulated execution of approved actions
  storage/          # Blomp S3-compatible path-style adapter
  cache/            # Upstash Redis caching, rate limits, locks
  events/           # Typed SSE publisher/subscriber & persistence bridge
  observability/    # Pino logger, correlation IDs, redacted Langfuse tracer
  evaluation/       # Paired-case, adversarial, and regression test harness
  ui/               # Shared Meero design tokens, brand assets, shadcn/AI Elements wrappers
```

## 5. Related Documents

- Module ownership: [`MODULE_BOUNDARIES.md`](MODULE_BOUNDARIES.md)
- Allowed imports: [`DEPENDENCY_RULES.md`](DEPENDENCY_RULES.md)
- Runtime pipeline: [`AGENT_ARCHITECTURE.md`](AGENT_ARCHITECTURE.md)
- API & Swagger: [`API_CONTRACTS.md`](API_CONTRACTS.md)
- Data model: [`DATA_MODEL.md`](DATA_MODEL.md)
