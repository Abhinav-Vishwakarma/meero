---
name: architecture-planning
description: Plan modular architecture, package boundaries, contracts, and ADRs for Meero before implementation.
---

# Architecture Planning Skill

Follow `AGENTS.md` for global governance. This skill governs **development agents** only.

- **Purpose:** Produce minimal, modular implementation plans respecting Meero's modular-monolith DAG and security invariants.
- **When to use:** New packages, cross-module features, contract changes, external integrations, or architectural tradeoffs.
- **When not to use:** Small localized bug fixes or copy/style tweaks within one existing module.
- **Required context:** `docs/architecture/SYSTEM_ARCHITECTURE.md`, `MODULE_BOUNDARIES.md`, `DEPENDENCY_RULES.md`, `docs/adr/README.md`, `docs/tracking/PROJECT_TRACKER.md`.
- **Preconditions:** Requirements clear; existing codebase inspected so no duplicate modules are proposed.
- **Workflow:** (1) Identify owning module(s). (2) Map contracts & data flow. (3) Check DAG dependency rules. (4) Identify security/tenant/authz boundaries. (5) Draft minimal phased plan + ADR if lasting decision. (6) Register task in `PROJECT_TRACKER.md`.
- **Security considerations:** Verify fail-closed boundaries, tenant isolation, LLM-vs-deterministic split, and zero secret exposure in design.
- **Validation requirements:** Cross-check plan against `DEPENDENCY_RULES.md` prohibitions and `HACKATHON_SCOPE.md` priorities (P0 first).
- **Expected deliverables:** Concise plan, updated tracker entry, and ADR in `docs/adr/` when warranted.
- **Completion checklist:** No circular deps · No empty placeholder packages · Authoritative owner assigned · Security boundary named.
- **Common failure patterns:** Premature microservices · Speculative abstractions · Business logic in `apps/web` or route handlers · Generic `utils` package.
- **References:** `SYSTEM_ARCHITECTURE.md`, `MODULE_BOUNDARIES.md`, `DEPENDENCY_RULES.md`.
