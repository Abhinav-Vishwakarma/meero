---
name: zustand-store-development
description: Build minimal, selector-safe Zustand stores strictly for Meero client-side and UI state.
---

# Zustand Store Development Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Manage shared client-side UI/application state cleanly without duplicating server state.
- **When to use:** Sidebar visibility, theme/layout prefs, modal/drawer state, temporary composer drafts, or local React Flow canvas state.
- **When not to use:** Server/API data (use TanStack Query), form state (use React Hook Form + Zod), shareable filters/tabs (use URL params), or single-component toggles (`useState`).
- **Required context:** `docs/architecture/STATE_MANAGEMENT.md`, `docs/security/DATA_PROTECTION.md`.
- **Preconditions:** Verified state must be shared across components and is not server state.
- **Workflow:** (1) Create small domain-scoped store (no monolithic god store). (2) Define typed state + actions. (3) Export selector hooks to avoid unnecessary rerenders. (4) Wire reset action on logout and org switch.
- **Security considerations:** **Never** persist auth tokens, confidential evidence, authorization decisions, or sensitive server data in `localStorage`/`sessionStorage`.
- **Validation requirements:** Unit test state transitions and reset behavior; check rerender scope.
- **Expected deliverables:** Typed Zustand store with atomic selectors and reset handler.
- **Completion checklist:** UI state only · Atomic selectors · No sensitive persistence · Reset wired on logout/org-switch.
- **Common failure patterns:** Mirroring TanStack Query data into Zustand · Subscribing to entire store object · Persisting sensitive drafts.
- **References:** `STATE_MANAGEMENT.md`, `DATA_PROTECTION.md`.
