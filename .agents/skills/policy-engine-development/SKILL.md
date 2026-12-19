---
name: policy-engine-development
description: Build versioned, deterministic policy resolution and rule evaluation with exact minor-unit math.
---

# Policy Engine Development Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Implement reproducible, LLM-free policy rule evaluation and version lifecycle management.
- **When to use:** Working in `packages/policy-engine`, `packages/risk-engine`, or `packages/decision-engine`.
- **When not to use:** LLM intent/claim extraction (use `ai-agent-development`).
- **Required context:** `docs/architecture/AGENT_ARCHITECTURE.md`, `DATA_MODEL.md`, `DEPENDENCY_RULES.md`, `docs/engineering/VALIDATION_RULES.md`.
- **Preconditions:** Policy rule schema defined in `packages/contracts`; active/effective-date semantics agreed.
- **Workflow:** (1) Keep evaluator pure (zero DB/Redis/HTTP/LLM imports). (2) Resolve only active, effective-dated `policy_version` matching org/department/category. (3) Evaluate monetary rules strictly with integer minor units + exact currency. (4) Check approved exceptions explicitly. (5) Return structured outcomes (`pass`/`fail`/`not_applicable`/`needs_info`/`conflict`) with rule code and `policy_version_id`. (6) Invalidate Redis policy cache on publish/retire.
- **Security considerations:** Missing required evidence → `needs_info` (`request_info`), NOT blind `reject`. Equal-authority conflict → `escalate`. Pin exact version IDs on decisions.
- **Validation requirements:** Boundary unit tests (exact limit, limit + 1 minor unit, currency mismatch, expired policy, valid exception, outdated policy citation).
- **Expected deliverables:** Pure evaluator functions, Zod schemas, comprehensive unit tests.
- **Completion checklist:** Zero LLM dependency · Minor-unit math · Immutable published versions · Cache invalidation wired.
- **Common failure patterns:** Float math · Matching retired policies · Auto-rejecting missing info · Losing version provenance.
- **References:** `AGENT_ARCHITECTURE.md`, `VALIDATION_RULES.md`, `ADR-0004`.
