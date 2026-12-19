# Meero Brand Guidelines

## 1. Brand Identity

- **Product name:** **Meero**
- **Full form:** **M**ulti-source **E**vidence **E**valuation and **R**isk **O**rchestration (**MEERO**)
- **Tagline:** **Verify before you act.**
- **Personality:** Intelligent, trustworthy, futuristic, professional, and approachable.
- **Inspiration:** Google Gemini serves as the visual and interaction inspiration (clean typography, generous whitespace, fluid AI feedback, calm surfaces), without copying Gemini branding or proprietary assets.

## 2. Logo & Mark

- **Monogram:** Minimal geometric `M` mark using the Meero brand gradient (`#49D8FF → #818CF8 → #C084FC`).
- **Wordmark:** Lowercase `meero` set in Geist Sans (clean medium/semibold tracking).
- **Clear space:** Maintain minimum clear space equal to `0.5×` the monogram height on all sides.
- **Do not:** Stretch, distort, rotate, recolor with unapproved gradients, or place low-contrast marks on busy backgrounds.

### Reusable Brand Assets (`assets/brand/`)
| File | Usage |
|---|---|
| `meero-logo-mark.svg` | Icon mark for sidebars, avatars, and headers |
| `meero-logo-dark.svg` | Full logo for dark backgrounds (`#0B0D17` / `#121522`) |
| `meero-logo-light.svg` | Full logo for light backgrounds (`#F8FAFC` / `#FFFFFF`) |
| `meero-logo-animated.svg` | Subtle animated loading / startup logo (respects `prefers-reduced-motion`) |
| `favicon.svg` | Browser favicon / app icon |

## 3. Core Brand Palette

| Name | Hex | Role |
|---|---|---|
| Neon Cyan | `#49D8FF` | Gradient start, active AI highlight |
| Indigo | `#818CF8` | Gradient midpoint, interactive accent (dark theme) |
| Violet | `#C084FC` | Gradient end, escalated/AI orchestration accent |
| Midnight | `#0B0D17` | Primary dark background |

**Brand Gradient:** `linear-gradient(135deg, #49D8FF, #818CF8, #C084FC)`

## 4. Visual Restraint Rules

- Reserve neon cyan/indigo/violet accents and gradient glows for **AI interactions, brand moments, and active execution states**.
- Keep enterprise dashboards, tables, policy editors, audit logs, and admin pages calm, crisp, and highly readable.
- Avoid excessive glassmorphism, heavy drop shadows, or decorative gradients.
- Full semantic token definitions live in [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md).
