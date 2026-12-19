---
name: reusable-component-development
description: Build reusable Meero UI components following the AI Elements and shadcn/ui component-first hierarchy.
---

# Reusable Component Development Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Create clean, token-driven, accessible shared components without duplicating AI Elements or shadcn/ui.
- **When to use:** Only when Vercel AI Elements or shadcn/ui cannot satisfy a Meero-specific UI need (e.g., `DecisionSummaryCard`, `EvidenceVerificationCard`).
- **When not to use:** One-off layout wrappers or rebuilding existing chat/primitive components.
- **Required context:** `docs/design/BRAND_GUIDELINES.md`, `DESIGN_SYSTEM.md`, `COMPONENT_RULES.md`, `ACCESSIBILITY.md`.
- **Preconditions:** Confirmed no equivalent exists in `packages/ui`, AI Elements, or shadcn/ui.
- **Workflow:** (1) Define minimal typed props/variants. (2) Use semantic CSS variables (`--bg`, `--surface`, `--border`, etc.), Geist fonts, Lucide icons, 4px spacing, and centralized Motion presets. (3) Support keyboard focus, ARIA labels, icon+text alongside status color, and reduced motion. (4) Export from owning module/barrel. (5) Disclose third-party primitives in `PROMPTS.md`.
- **Security considerations:** Never use `dangerouslySetInnerHTML`, `eval`, or arbitrary model-generated UI/code.
- **Validation requirements:** Typecheck, lint, component tests/visual check in light & dark themes.
- **Expected deliverables:** Reusable component, typed props, tests where stateful/interactive.
- **Completion checklist:** Component-first verified · Tokens only · Zero business logic inside · Light & dark theme verified · Reduced-motion safe.
- **Common failure patterns:** Hardcoded hex colors · Overusing neon glows on admin UI · Embedding API calls inside pure UI cards · Exposing private reasoning text.
- **References:** `COMPONENT_RULES.md`, `BRAND_GUIDELINES.md`, `DESIGN_SYSTEM.md`.
