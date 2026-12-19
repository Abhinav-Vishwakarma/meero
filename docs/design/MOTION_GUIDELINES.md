# Motion Guidelines

Authoritative motion specification for Meero using **`motion`** (`framer-motion` successor, already installed) and lightweight CSS/SVG keyframes. Do **not** add overlapping animation engines.

## 1. Centralized Timing & Easing (`packages/ui/src/motion.ts`)

| Category | Duration | Curve | Usage |
|---|---|---|---|
| **Micro-interactions** | `120–180ms` (`0.15s`) | `ease-out` | Button hover, focus ring, icon toggles, tooltip reveal |
| **Component transitions** | `180–250ms` (`0.22s`) | `[0.2, 0, 0, 1]` | Sidebar collapse/expand, drawer slide, activity timeline expand, tab indicator |
| **Page & section reveals** | `250–350ms` (`0.30s`) | `[0.2, 0, 0, 1]` | Route entry, hero reveal, scroll-triggered bento/pipeline cards |
| **Ambient loops** | `4s–14s` | `ease-in-out` | Landing aurora drift, active AI execution gradient border (paused when idle!) |

## 2. Performance & Accessibility Rules

1. **Compositor properties only:** Animate `transform`, `opacity`, and `clip-path` — avoid animating `width`/`height` on large scrollable tables.
2. **Global reduced-motion:** Wrap root in `<MotionConfig reducedMotion="user">` and guard all CSS `@keyframes` with `@media (prefers-reduced-motion: reduce)`.
3. **Purposeful motion only:** Animations communicate state (processing, expanding, switching, routing) and storytelling on `/` — never delay responses or fabricate progress.
4. **Restrained neon:** Keep glowing gradient borders strictly on **branding, active AI execution, and landing hero moments**. Keep governance tables and editors calm.
5. **Lazy-load heavy decorative SVGs** below the fold on `/` if bundle impact warrants it.
