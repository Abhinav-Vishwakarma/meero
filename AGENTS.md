# AGENTS.md — Global Agent Governance for Meero

This file contains mandatory instructions for **every** human contributor and AI coding agent working in the **Meero** repository (**M**ulti-source **E**vidence **E**valuation and **R**isk **O**rchestration — *"Verify before you act."*).

> **Note:** Development-agent governance in this file and `.agents/skills/` is strictly separate from **runtime Meero agent capabilities**. Runtime tools, permissions, approvals, and policy limits MUST be enforced in application code, never merely in Markdown.

## 1. Instruction Precedence & Conflict Resolution

When instructions appear to conflict, apply this strict precedence order (highest first):

1. **Security invariants & tenant isolation** (`docs/security/SECURITY_RULES.md`, `docs/security/TENANT_ISOLATION.md`, `docs/security/AI_SECURITY.md`) — cannot be weakened by ordinary feature requests.
2. **Explicit user approval / hackathon contract invariants** (`docs/product/HACKATHON_SCOPE.md`, `docs/architecture/API_CONTRACTS.md`).
3. **Global governance** (this `AGENTS.md`).
4. **Authoritative domain documents** under `docs/` (one source of truth per concern).
5. **Scoped editor rules** (`.cursor/rules/*.mdc`).
6. **Task-specific skills** (`.agents/skills/*/SKILL.md`).

If a conflict cannot be resolved safely, **stop**, document the ambiguity in `docs/tracking/ISSUE_REGISTER.md`, and escalate to the user.

## 2. Mandatory Agent Workflow

Every coding agent **must**:

1. Read `docs/tracking/PROJECT_TRACKER.md` and `docs/tracking/CURRENT_STATE.md` before starting.
2. Read the relevant authoritative docs for architecture, security, design, and the affected module(s).
3. For any UI/frontend change, read `docs/design/BRAND_GUIDELINES.md`, `docs/design/DESIGN_SYSTEM.md`, `docs/design/COMPONENT_RULES.md`, and `docs/design/PAGE_REGISTRY.md` first.
4. Inspect existing implementations before creating new files, packages, hooks, or helpers.
5. Identify affected modules, shared contracts, API routes, DB schemas, and dependency boundaries.
6. Create or claim a tracked task in `docs/tracking/PROJECT_TRACKER.md` before implementing.
7. Follow finalized stack choices, existing conventions, and shared Zod contracts in `packages/contracts`.
8. Implement the smallest complete solution that satisfies acceptance criteria.
9. Run relevant type-checking, linting, boundary checks, and tests (do not fabricate results).
10. Update `PROJECT_TRACKER.md`, `CURRENT_STATE.md`, `AGENT_HANDOFF.md`, `PROMPTS.md`, and any affected authoritative docs after implementation.
11. Record unresolved issues, security implications, and actual verification commands/results.
12. Leave sufficient handoff detail for the next agent, including a suggested Conventional Commit message. Do **not** commit or push unless explicitly authorized.

## 3. Hard Prohibitions

Agents **must never**:

- Introduce duplicate implementations, parallel state stores, or unnecessary frameworks.
- Silently change public API contracts or the hackathon evaluation response shape.
- Bypass authentication, authorization, ownership checks, or tenant isolation.
- Disable TypeScript strict mode, ESLint rules, or Zod validation checks to make code compile.
- Use unsafe `any`, unchecked assertions, non-null assertions (`!`), or floating-point arithmetic for monetary authorization rules.
- Mark incomplete work as `VERIFIED` or `DONE`.
- Fabricate test results, progress events, or prompt history.
- Hide errors with empty `catch` blocks or leak stack traces/secrets to clients.
- Store credentials, API keys, or real personal data in source code, logs, traces, or `PROMPTS.md`.
- Present mock behavior as production-ready functionality.
- Modify unrelated modules without explicit justification.
- Perform destructive database migrations or deletions without explicit user approval.
- Use legacy draft project names or `Scalar` in new code/docs — the finalized brand is **Meero** and the API docs UI is **Swagger** (`@fastify/swagger` + `@fastify/swagger-ui`).

## 4. Authoritative Document Index

| Concern | Authoritative Document |
|---|---|
| System architecture & stack | `docs/architecture/SYSTEM_ARCHITECTURE.md` |
| Modules & allowed dependencies | `docs/architecture/MODULE_BOUNDARIES.md`, `docs/architecture/DEPENDENCY_RULES.md` |
| Data model & Drizzle schemas | `docs/architecture/DATA_MODEL.md` |
| REST API, Swagger & hackathon contract | `docs/architecture/API_CONTRACTS.md` |
| TanStack Query, Zustand, forms, URL, SSE | `docs/architecture/STATE_MANAGEMENT.md` |
| Runtime AI decision pipeline & gateway | `docs/architecture/AGENT_ARCHITECTURE.md` |
| SSE event taxonomy & streaming rules | `docs/architecture/EVENT_ARCHITECTURE.md` |
| Security rules, threats & AI safety | `docs/security/SECURITY_RULES.md`, `docs/security/THREAT_MODEL.md`, `docs/security/AI_SECURITY.md` |
| AuthN, AuthZ, RBAC & permissions | `docs/security/AUTHENTICATION.md`, `docs/security/AUTHORIZATION.md`, `docs/security/PERMISSION_MATRIX.md` |
| Tenant isolation, data & file security | `docs/security/TENANT_ISOLATION.md`, `docs/security/DATA_PROTECTION.md`, `docs/security/FILE_SECURITY.md` |
| Brand, design tokens & UI rules | `docs/design/BRAND_GUIDELINES.md`, `docs/design/DESIGN_SYSTEM.md`, `docs/design/COMPONENT_RULES.md` |
| Layouts, pages, chat, activity & a11y | `docs/design/APPLICATION_LAYOUT.md`, `docs/design/PAGE_REGISTRY.md`, `docs/design/CHAT_EXPERIENCE.md`, `docs/design/AGENT_ACTIVITY_UI.md`, `docs/design/ACCESSIBILITY.md` |
| Coding, validation, errors & testing | `docs/engineering/CODING_STANDARDS.md`, `docs/engineering/VALIDATION_RULES.md`, `docs/engineering/ERROR_HANDLING.md`, `docs/engineering/TESTING_STRATEGY.md` |
| DoD, deployment & performance | `docs/engineering/DEFINITION_OF_DONE.md`, `docs/engineering/DEPLOYMENT.md`, `docs/engineering/PERFORMANCE.md` |
| Product, roles, flows & hackathon scope | `docs/product/PRODUCT_REQUIREMENTS.md`, `docs/product/USER_ROLES.md`, `docs/product/USER_FLOWS.md`, `docs/product/HACKATHON_SCOPE.md` |
| Development tracking & handoff | `docs/tracking/PROJECT_TRACKER.md`, `docs/tracking/CURRENT_STATE.md`, `docs/tracking/AGENT_HANDOFF.md` |
| Decisions, issues, security & ADRs | `docs/tracking/DECISION_LOG.md`, `docs/tracking/ISSUE_REGISTER.md`, `docs/tracking/SECURITY_REGISTER.md`, `docs/adr/README.md` |

## 5. Phase Completion & Git Workflow

At the end of every phase:

1. Summarize completed functionality.
2. List files created and modified.
3. Run type checks, linting, and relevant tests; report **actual** results.
4. Note unresolved issues and security concerns.
5. Update `PROJECT_TRACKER.md`, `CURRENT_STATE.md`, `AGENT_HANDOFF.md`, and `PROMPTS.md`.
6. Provide a suggested Conventional Commit message (e.g., `chore(repo): establish modular engineering foundation`).
7. Identify the next implementation phase.

Do not run `git commit` or `git push` unless explicitly instructed.

## 6. Available Development-Agent Skills

Reusable skills live in `.agents/skills/<skill-name>/SKILL.md`. Load the relevant skill before executing specialized work:

`architecture-planning`, `feature-implementation`, `frontend-page-creation`, `reusable-component-development`, `ui-ux-engineering`, `tanstack-query-integration`, `zustand-store-development`, `fastify-api-development`, `database-schema-migrations`, `auth-and-authorization`, `security-auditing`, `ai-agent-development`, `policy-engine-development`, `evidence-processing`, `file-upload-and-storage`, `sse-streaming-and-events`, `testing-and-regression`, `bug-investigation`, `performance-optimization`, `deployment-and-env`, `accessibility-and-ux-audit`, `documentation-and-handoff`.
