---
name: documentation-and-handoff
description: Maintain Meero's single-source-of-truth docs, Fumadocs separation, tracking registers, PROMPTS.md, and phase handoffs.
---

# Documentation & Agent Handoff Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Keep authoritative docs, trackers, ADRs, `PROMPTS.md`, and handoff notes accurate and free of drift.
- **When to use:** At the end of every phase or significant change, or when updating public Fumadocs / Swagger docs.
- **When not to use:** Do not copy-paste rules across docs — link to the single authoritative document instead.
- **Required context:** `AGENTS.md`, `docs/tracking/PROJECT_TRACKER.md`, `CURRENT_STATE.md`, `AGENT_HANDOFF.md`, `PROMPTS.md`.
- **Preconditions:** Actual changes implemented and checks/tests executed.
- **Workflow:** (1) Update only the authoritative doc(s) whose concern changed. (2) Keep public Fumadocs (`apps/web/content/`) strictly separate from confidential internal `docs/`. (3) Update `PROJECT_TRACKER.md` statuses honestly (no premature `DONE`). (4) Update `CURRENT_STATE.md` summary. (5) Prepend factual entry to `AGENT_HANDOFF.md` with files changed, commands/results, open issues, next step, and suggested Conventional Commit. (6) Append genuine AI-assisted entry to `PROMPTS.md`.
- **Security considerations:** Never include secrets, API keys, real PII, or private internal security details in public Fumadocs or `PROMPTS.md`.
- **Validation requirements:** Check for broken relative links and ensure zero legacy draft names or Scalar references remain.
- **Expected deliverables:** Synchronized trackers, handoff note, `PROMPTS.md` entry, updated authoritative docs.
- **Completion checklist:** Single source of truth preserved · Honest test results · Conventional Commit suggested · No auto-commit/push.
- **Common failure patterns:** Duplicating task status across multiple files · Fabricating prompts/test results · Leaking internal docs into Fumadocs.
- **References:** `AGENTS.md`, `PROJECT_TRACKER.md`, `AGENT_HANDOFF.md`, `PROMPTS.md`.
