---
name: frontend-page-creation
description: Create a new Next.js page in Meero following shells, PAGE_REGISTRY, design tokens, state rules, and accessibility.
---

# Frontend Page Creation Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Build consistent, responsive, accessible App Router pages inside the approved Meero shells.
- **When to use:** Adding or substantially refactoring a page listed in `docs/design/PAGE_REGISTRY.md`.
- **When not to use:** Creating standalone reusable UI primitives (use `reusable-component-development`).
- **Required context:** `docs/design/BRAND_GUIDELINES.md`, `DESIGN_SYSTEM.md`, `APPLICATION_LAYOUT.md`, `PAGE_REGISTRY.md`, `ACCESSIBILITY.md`, `docs/architecture/STATE_MANAGEMENT.md`.
- **Preconditions:** Route, shell, permissions, and API contracts exist or are mocked safely in dev fixtures only.
- **Workflow:** (1) Select exact shell (1 of 6). (2) Compose page header, URL-synced filters, and existing components. (3) Wire data with TanStack Query hooks (no raw `fetch`). (4) Implement loading skeleton, empty, error+retry, and success states. (5) Verify responsive breakpoints and keyboard/contrast a11y.
- **Security considerations:** UX permission checks only — never rely on client gating for security. Never render untrusted HTML. Clear caches on logout/org-switch.
- **Validation requirements:** Typecheck, lint, `axe-core` (`jsdom`) checks, and manual responsive & keyboard walkthrough on core pages.
- **Expected deliverables:** Page route, colocated feature hooks/components, updated `PAGE_REGISTRY.md` if route/meta changed.
- **Completion checklist:** Correct shell · All 4 UI states · WCAG AA contrast · Mobile safe · No hardcoded hex colors or timings.
- **Common failure patterns:** Inventing new page chrome · Duplicating server state in Zustand · Missing empty/error states · Forgetting reduced motion.
- **References:** `PAGE_REGISTRY.md`, `APPLICATION_LAYOUT.md`, `STATE_MANAGEMENT.md`.
