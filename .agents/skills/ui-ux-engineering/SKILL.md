---
name: ui-ux-engineering
description: Apply Meero's finalized Gemini-inspired branding, semantic tokens, AI Elements composition, and Motion UX standards.
---

# UI/UX Engineering Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Maintain cohesive, intelligent, accessible Gemini-inspired visual and interaction quality across Meero.
- **When to use:** Any visual polish, design token update, conversational UX refinement, layout adjustment, or animation implementation.
- **When not to use:** Backend-only, database, or pure policy-engine tasks.
- **Required context:** `docs/design/BRAND_GUIDELINES.md`, `DESIGN_SYSTEM.md`, `COMPONENT_RULES.md`, `CHAT_EXPERIENCE.md`, `AGENT_ACTIVITY_UI.md`, `ACCESSIBILITY.md`.
- **Preconditions:** Theme tokens and Motion presets inspected before introducing styles.
- **Workflow:** (1) Align visual hierarchy with product personality (calm enterprise tables; vibrant restrained cyan/indigo/violet accents only for AI/brand/active states). (2) Prefer Vercel AI Elements + shadcn/ui styled via Meero tokens. (3) Apply Motion durations (`120–180ms`, `180–250ms`, `250–350ms`) with `prefers-reduced-motion`. (4) Ensure progressive disclosure, clear empty/error states, and mobile-first ergonomics.
- **Security considerations:** Truthful activity UI only (never fake progress or percentages); zero hidden reasoning; status always includes icon + text label.
- **Validation requirements:** Contrast check (WCAG AA) in both `#0B0D17` dark and `#F8FAFC` light themes; keyboard-only walkthrough.
- **Expected deliverables:** Polished, token-compliant UI matching Meero brand guidelines without copying Gemini proprietary assets.
- **Completion checklist:** Zero hardcoded colors/timings · Brand assets from `assets/brand/` · Restrained glow · Reduced motion honored · Consistent dark/light parity.
- **Common failure patterns:** Neon overload on tables/forms · Copying proprietary logos · Fabricated loading animations · Poor light-theme contrast on `#49D8FF`.
- **References:** `BRAND_GUIDELINES.md`, `DESIGN_SYSTEM.md`, `CHAT_EXPERIENCE.md`, `AGENT_ACTIVITY_UI.md`.
