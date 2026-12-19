# Accessibility Standards (WCAG 2.1 AA)

Meero targets **WCAG 2.1 AA** compliance across all shells, dashboards, conversational views, and Fumadocs pages.

## 1. Mandatory Requirements

- **Color contrast:** `>= 4.5:1` for normal text, `>= 3:1` for large text (`>= 18px` bold / `>= 24px` normal) and UI control boundaries in **both** light and dark themes.
- **Never color alone:** Always pair semantic status colors (`approve`, `reject`, `request_info`, `escalate`) with an explicit **icon and text label**.
- **Keyboard navigation:** All interactive controls, sidebars, drawers, dialogs, tables, composer attachments, and suggested actions must be reachable via `Tab` and operable via `Enter`/`Space`/`Escape` with clearly visible focus indicators.
- **Semantic HTML & ARIA:** Use proper landmarks (`header`, `nav`, `main`, `aside`), heading hierarchy, `label`/`aria-label` on icon buttons, `aria-expanded` on collapsible activity timelines, and `aria-describedby` for form validation errors.
- **Live regions:** Announce new assistant status milestones (`request_info`, `decision.completed`, errors) using `aria-live="polite"` (and `assertive` only for urgent errors). Do not announce every token delta individually.
- **Motion:** Honor `@media (prefers-reduced-motion: reduce)` and Framer Motion `MotionConfig reducedMotion="user"`.
- **Responsive zoom:** Layouts must remain usable at `200%` browser zoom and `320px` minimum viewport width without clipping essential actions.

## 2. Verification

- Run automated checks (`axe-core` with Vitest + `jsdom`) and mathematical WCAG AA contrast ratio assertions on core UI components.
- Perform manual keyboard-only and visual walkthrough on core P0 pages (`/`, `/demo`, `/assistant`, `/decisions/[id]`, `/docs`).
