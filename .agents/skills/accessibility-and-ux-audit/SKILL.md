---
name: accessibility-and-ux-audit
description: Audit Meero UI pages and components for WCAG 2.1 AA compliance, contrast, keyboard nav, and reduced motion.
---

# Accessibility & UX Auditing Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Verify Meero stays usable, readable, keyboard-friendly, and WCAG AA compliant across light and dark themes.
- **When to use:** After building/updating pages, shells, modals, tables, chat composer, or activity timelines; before P0/P1 milestones.
- **When not to use:** Backend-only changes.
- **Required context:** `docs/design/ACCESSIBILITY.md`, `DESIGN_SYSTEM.md`, `BRAND_GUIDELINES.md`, `PAGE_REGISTRY.md`.
- **Preconditions:** Target pages runnable locally or in preview environment.
- **Workflow:** (1) Check contrast ratios (`>= 4.5:1` text, `>= 3:1` UI) in both `#0B0D17` dark and `#F8FAFC` light themes. (2) Verify semantic status badges pair color + icon + text label. (3) Walk core flows keyboard-only (`Tab`, `Enter`, `Space`, `Esc`, visible focus ring). (4) Check ARIA landmarks, labels, `aria-expanded`, `aria-describedby`, and `aria-live` announcements. (5) Test `prefers-reduced-motion` and `200%` zoom / `320px` width. (6) Run Vitest `axe-core` (`jsdom`) checks and manual browser verification.
- **Security considerations:** Confirm accessible error messages never leak internal stacks or sensitive data.
- **Validation requirements:** Record actual findings and `axe-core` output honestly; fix Critical/Serious issues before marking `DONE`.
- **Expected deliverables:** Concise audit findings, fixes, updated `ISSUE_REGISTER.md` for deferred items.
- **Completion checklist:** Light & dark contrast · Icon+text statuses · Keyboard complete · Reduced motion verified · Mobile zoom safe.
- **Common failure patterns:** Color-only status dots · Missing icon-button `aria-label` · Announcing every streamed token · Broken focus trap in dialogs.
- **References:** `ACCESSIBILITY.md`, `DESIGN_SYSTEM.md`, `PAGE_REGISTRY.md`.
