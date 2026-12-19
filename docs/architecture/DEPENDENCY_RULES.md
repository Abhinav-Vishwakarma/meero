# Dependency Rules

Meero enforces a strict directed acyclic dependency graph (DAG). Circular dependencies are forbidden at both package and file levels.

## 1. Layered Dependency Direction

```text
apps/web ──────────► packages/ui, packages/contracts, packages/config
apps/api ──────────► all backend domain, security, infra, and contracts packages

packages/agent-core ──► model-gateway, policy-engine, evidence-engine, risk-engine,
                        decision-engine, approval-engine, action-simulator,
                        authorization, events, observability, contracts

Domain engines ───────► contracts, observability (pure interfaces for repos/ports)
  (policy, evidence, risk, decision, approval, action-simulator, organizations, conversations)

packages/authorization ─► contracts (pure evaluator); database via adapter in api
packages/identity ──────► contracts, observability (Clerk SDK isolated here)
packages/model-gateway ─► contracts, observability (Gemini/Groq SDKs isolated here)
packages/database ──────► contracts, config
packages/cache ─────────► contracts, config, observability
packages/storage ───────► contracts, config, observability
packages/events ────────► contracts, observability
packages/ui ────────────► contracts (display types/enums only), config
packages/contracts ─────► zod only (zero internal workspace dependencies)
packages/config ────────► zero internal workspace dependencies
```

## 2. Explicit Prohibitions

| Source | Forbidden Import | Reason |
|---|---|---|
| `packages/contracts` | Any `apps/*` or other `packages/*` | Contracts must remain portable and dependency-free |
| `apps/web` | `apps/api`, `packages/database`, `packages/cache`, `packages/storage`, `packages/model-gateway`, `packages/policy-engine`, `packages/identity` | Browser must never import server secrets, DB clients, or backend engines |
| Pure domain engines | `fastify`, `next`, `react`, `drizzle-orm`, `@upstash/redis`, `@aws-sdk/*`, `@ai-sdk/*` | Domain rules must remain infrastructure-agnostic and unit-testable |
| Any module | `packages/<other>/src/internal/**` | Bypassing public `src/index.ts` breaks encapsulation |
| `packages/policy-engine` | `packages/model-gateway` | Deterministic policy evaluation must never depend on an LLM |
| `packages/authorization` | `packages/model-gateway` | Permissions must never be decided by an LLM |
| `packages/cache` | Domain engines | Cache is a leaf infrastructure adapter |
| `packages/action-simulator` | Real external side-effecting APIs | Hackathon actions must remain simulated |

## 3. Enforcement Strategy (Phase 1+)

When monorepo scaffolding is added in Phase 1:

1. Configure ESLint boundary rules (`eslint-plugin-boundaries` or `no-restricted-imports`) matching this table.
2. Add a CI script in `scripts/` verifying zero circular dependencies (e.g., `madge --circular` or `dependency-cruiser`) and package `exports` integrity.
3. Run dependency checks inside GitHub Actions on every pull request.
4. Any exception requires a documented ADR in `docs/adr/` and explicit review.
