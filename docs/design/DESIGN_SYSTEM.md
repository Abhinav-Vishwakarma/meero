# Design System & Semantic Tokens

All Meero UI colors, spacing, typography, radii, shadows, and animation timings MUST come from centralized semantic tokens (`packages/ui`). Never scatter hardcoded hex values or arbitrary timings across feature components.

## 1. Color Tokens

### Dark Theme (`[data-theme="dark"]` / `.dark`)
| Token | Hex | Usage |
|---|---|---|
| `--bg` | `#0B0D17` | App canvas / Midnight background |
| `--surface` | `#121522` | Cards, sidebars, panels |
| `--surface-elevated` | `#1A1E2E` | Modals, popovers, active cards, composer |
| `--border` | `#282D40` | Dividers, input borders, card outlines |
| `--text-primary` | `#F1F5F9` | Headings, primary body text |
| `--text-secondary` | `#B5B8CC` | Metadata, captions, secondary labels |
| `--accent-primary` | `#818CF8` | Primary interactive accent |
| `--brand-cyan` | `#49D8FF` | Brand/AI start accent |
| `--brand-violet` | `#C084FC` | Brand/AI end accent |

### Light Theme (`:root` / `.light`)
| Token | Hex | Usage |
|---|---|---|
| `--bg` | `#F8FAFC` | App canvas |
| `--surface` | `#FFFFFF` | Cards, sidebars, panels |
| `--surface-elevated` | `#F1F5F9` | Elevated controls, subtle fills |
| `--border` | `#E2E8F0` | Dividers, input borders |
| `--text-primary` | `#0F172A` | Headings, primary body text |
| `--text-secondary` | `#64748B` | Metadata, captions, secondary labels |
| `--accent-primary` | `#4F46E5` | Primary interactive accent (WCAG AA compliant on white) |

### Semantic Status Colors
| Meaning | Base Hex | Usage |
|---|---|---|
| Approved / Success | `#22C55E` | `approve`, verified evidence, passed rules |
| Rejected / Error | `#EF4444` | `reject`, failed rules, validation/runtime errors |
| Pending / Warning | `#F59E0B` | `request_info`, pending review, missing evidence |
| Information | `#3B82F6` | Neutral system info, active retrieval |
| Escalated | `#A855F7` | `escalate`, conflict detected, human review required |

> **Accessibility note:** Use darker foreground text variants on light backgrounds (e.g., `#15803D` for success text on white) or tinted pill backgrounds to maintain **WCAG AA** contrast (`>= 4.5:1` normal text, `>= 3:1` large text/UI).

### Brand Gradient
`--brand-gradient: linear-gradient(135deg, #49D8FF, #818CF8, #C084FC);`

## 2. Typography & Iconography

- **Primary font:** `Geist Sans`
- **Monospace font:** `Geist Mono` (IDs, hashes, policy codes, JSON previews, correlation IDs)
- **Icons:** `Lucide React` (consistent `16px`/`18px`/`20px` stroke scale)
- **Base scale:** Clear hierarchy (`display`, `h1`, `h2`, `h3`, `body`, `body-sm`, `caption`, `mono-xs`).

## 3. Spacing, Radii & Shadows

- **Base spacing unit:** `4px` (`1` = `4px`, `2` = `8px`, `3` = `12px`, `4` = `16px`, `6` = `24px`, `8` = `32px`).
- **Radii:** `--radius-sm` `6px`, `--radius-md` `10px`, `--radius-lg` `14px`, `--radius-xl` `20px` (floating chat composer / dialogs), `--radius-full` `9999px` (pills/avatars).
- **Shadows:** Minimal hairline borders (`1px solid var(--border)`) over heavy shadows; subtle elevation only for popovers/modals/floating composer.
- **Breakpoints:** Mobile-first (`sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`, `2xl: 1536px`).

## 4. Motion System (`Motion` + CSS)

| Category | Duration | Curve | Examples |
|---|---|---|---|
| Micro-interactions | `120–180ms` | `ease-out` | Hover, focus ring, button press, icon toggle |
| Component transitions | `180–250ms` | `[0.2, 0, 0, 1]` | Sidebar collapse, activity timeline expand, card reveal |
| Page transitions | `250–350ms` | `[0.2, 0, 0, 1]` | Route entry, modal/drawer presentation |

- **Respect `prefers-reduced-motion`:** Disable decorative gradients, shimmer, and non-essential transforms when reduced motion is requested.
- **Truthful motion:** AI processing glow and activity animations run **only** while genuine backend execution events are active. Never delay responses to show animation.
- Centralize Motion presets in `packages/ui/src/motion.ts`.
- Full surface direction (Galxe-inspired landing, Gemini-inspired assistant, Linear-inspired governance), motion rules, and role navigation live in [`LANDING_PAGE_SPEC.md`](LANDING_PAGE_SPEC.md), [`MOTION_GUIDELINES.md`](MOTION_GUIDELINES.md), [`ROLE_NAVIGATION.md`](ROLE_NAVIGATION.md), and [`UI_FLOW_REGISTRY.md`](UI_FLOW_REGISTRY.md).
