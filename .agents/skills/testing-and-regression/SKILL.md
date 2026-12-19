---
name: testing-and-regression
description: Write and execute deterministic unit, authorization, tenant-isolation, adversarial, and axe-core accessibility tests.
---

# Testing & Regression Verification Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Verify correctness, security, decision accuracy, and UI reliability with honest, reproducible tests.
- **When to use:** Alongside every feature, bug fix, policy change, security hardening, or phase gate.
- **When not to use:** Pure documentation typo fixes (run link/consistency check instead).
- **Required context:** `docs/engineering/TESTING_STRATEGY.md`, `docs/security/AI_SECURITY.md`, `docs/product/HACKATHON_SCOPE.md`.
- **Preconditions:** Target module and acceptance criteria known; deterministic fictional fixtures used.
- **Workflow:** (1) Choose matching pyramid layer(s): pure unit, validation, authz/tenant negative tests, API/DB integration, gateway fallback, paired-case/adversarial, `axe-core` (`jsdom`) accessibility tests, and manual smoke walkthroughs. (2) Cover both positive and negative paths (incl. `request_info` vs `reject` and `escalate` on conflicts). (3) Execute tests and capture exact pass/fail output. (4) Add regression test for every bug fixed.
- **Security considerations:** Never use real PII/secrets in fixtures; never rely solely on mocks for critical DB/authz boundaries.
- **Validation requirements:** Actually run commands — **never** fabricate or extrapolate test results.
- **Expected deliverables:** Test files, exact command results recorded in `AGENT_HANDOFF.md` / `PROJECT_TRACKER.md`.
- **Completion checklist:** Deterministic fixtures · Positive & negative cases · Adversarial coverage where AI-adjacent · Honest results logged.
- **Common failure patterns:** Testing only happy paths · Flaky timers/network calls · Claiming unrun checks passed.
- **References:** `TESTING_STRATEGY.md`, `AI_SECURITY.md`, `DEFINITION_OF_DONE.md`.
