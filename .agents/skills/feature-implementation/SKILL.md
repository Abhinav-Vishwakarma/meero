---
name: feature-implementation
description: Deliver an end-to-end Meero feature cleanly across contracts, backend, frontend, tests, and tracking.
---

# Feature Implementation Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Implement the smallest complete vertical slice meeting acceptance criteria.
- **When to use:** Any tracked P0/P1/P2 feature task in `PROJECT_TRACKER.md`.
- **When not to use:** Pure architecture spikes, doc-only edits, or unverified bug triage.
- **Required context:** Task row in `PROJECT_TRACKER.md`, `CURRENT_STATE.md`, owning module docs, `CODING_STANDARDS.md`, `DEFINITION_OF_DONE.md`.
- **Preconditions:** Task claimed in `PROJECT_TRACKER.md`; dependencies met; existing code inspected.
- **Workflow:** (1) Update/add Zod contracts in `packages/contracts`. (2) Implement pure domain logic & unit tests. (3) Wire DB/storage/authz/API route + Swagger metadata. (4) Implement UI using tokens, AI Elements/shadcn, and TanStack Query/Zustand rules. (5) Verify checks & tests. (6) Update tracker, handoff, and `PROMPTS.md`.
- **Security considerations:** Enforce backend authz, `organization_id` scoping, Zod validation, and safe error envelopes.
- **Validation requirements:** Typecheck, lint, boundary check, unit/integration/negative-authz tests actually executed.
- **Expected deliverables:** Working slice, tests, updated docs/tracker, suggested Conventional Commit message.
- **Completion checklist:** Every applicable item in `DEFINITION_OF_DONE.md` checked honestly.
- **Common failure patterns:** Expanding scope into unrelated modules · Hardcoding mock data as prod · Skipping negative tests · Forgetting tracker updates.
- **References:** `DEFINITION_OF_DONE.md`, `CODING_STANDARDS.md`, `PROJECT_TRACKER.md`.
