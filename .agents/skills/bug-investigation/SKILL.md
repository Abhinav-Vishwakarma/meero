---
name: bug-investigation
description: Diagnose Meero bugs systematically using correlation IDs, logs, minimal repros, and regression tests.
---

# Bug Investigation Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Find root causes quickly and fix them cleanly without symptom patches or regressions.
- **When to use:** Test failures, wrong decisions (`approve`/`reject`/`request_info`/`escalate`), API errors, SSE drops, or UI glitches.
- **When not to use:** New feature design (use `architecture-planning`).
- **Required context:** `docs/tracking/ISSUE_REGISTER.md`, `CURRENT_STATE.md`, `docs/engineering/ERROR_HANDLING.md`, relevant module docs.
- **Preconditions:** Symptom, error code, or `correlationId` captured (redacted — no secrets).
- **Workflow:** (1) Reproduce deterministically (failing test or minimal script). (2) Trace `correlationId` through Pino logs, `agent_runs`, `execution_events`, `policy_evaluations`, and `model_usage`. (3) Isolate exact layer (UI, state cache, API contract, authz, DB, policy, evidence, gateway). (4) Fix root cause minimally — never suppress errors or disable checks. (5) Add regression test and verify. (6) Update `ISSUE_REGISTER.md` if notable.
- **Security considerations:** Check whether the bug exposes cross-tenant data, weakens authz, or leaks secrets — if so, log in `SECURITY_REGISTER.md`.
- **Validation requirements:** Failing test reproduces before fix and passes after fix; related suites pass.
- **Expected deliverables:** Root-cause summary, minimal fix, regression test, updated registers.
- **Completion checklist:** Repro verified · Root cause fixed · No empty catch/hack · Regression test passing · Honest results recorded.
- **Common failure patterns:** Guessing without reproducing · Patching UI to hide API bug · Modifying unrelated modules · Silencing TypeScript/lint.
- **References:** `ERROR_HANDLING.md`, `ISSUE_REGISTER.md`, `SECURITY_REGISTER.md`.
