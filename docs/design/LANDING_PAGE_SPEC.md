# Landing Page Specification (`/`)

Meero's public landing page combines **Galxe-inspired atmospheric storytelling** (dark midnight canvas, aurora gradient, crisp diamond grid, thin-bordered bento wireframe SVGs, warm/cool spotlight band, split technical diagrams, clean footer) with **100% original Meero branding and product identity**.

> **Honesty invariant:** Zero copied external assets, zero invented customer logos, zero fabricated user counts, testimonials, or fake performance metrics.

## 1. Section Blueprint (13 Sections)

1. **Floating Responsive Pill Navigation:** Meero geometric `M` monogram + lowercase `meero`, compact center pill links (`Product`, `Pipeline`, `Use Cases`, `Docs`), right CTAs (`Try Demo`, `Launch App`), theme toggle, mobile menu drawer.
2. **Cinematic Hero:** Full-bleed midnight (`#0B0D17`) canvas with animated cyan `#49D8FF` → indigo `#818CF8` → violet `#C084FC` aurora gradient, crisp low-opacity diamond grid overlay, and centered animated Meero monogram.
3. **Primary Headline:** **"Verify before you act."**
4. **Value Proposition & CTAs:** Concise explanation of *Multi-source Evidence Evaluation and Risk Orchestration* + **`Launch App`** (`/assistant`) and **`Try Live Demo`** (`/demo`) buttons.
5. **Animated Request-to-Decision Pipeline:** Original horizontal SVG flow (`Request` → `Evidence` → `Policy` → `Decision 2 Signals` → `Deterministic Engine` → `Outcome: approve | reject | request_info | escalate`) with animated data pulse honoring `prefers-reduced-motion`.
6. **Bento Feature Grid (Original Wireframe SVGs):** Thin-bordered (`#282D40`) asymmetric bento cards illustrating:
   - Deterministic Policy Firewall
   - Multi-Source Evidence & Authority Ranking
   - Gemini Decision 2 Hybrid Risk Scoring
   - 5-Model Quota-Aware Routing & Circuit Breakers
   - Real-Time SSE Execution Timeline
7. **Real-World Use Cases:** Clean cards for **Refunds**, **Expenses**, **Suspicious Payments**, and **Autonomous AI Governance**.
8. **Interactive Fictional Decision Demo:** Inline clickable scenario switcher (Compliant, Missing Receipt, Conflicting Records, Prompt Injection) rendering live `DecisionSummaryCard` — clearly labeled *Fictional Demo Data · Simulated Actions*.
9. **Paired-Case Simulation Showcase:** Side-by-side comparison proving persuasive/urgent tone never bypasses policy and missing evidence returns `request_info` instead of auto-reject.
10. **Developer API & Documentation Section:** Crisp monospace snippet (`POST /api/v1/decisions/evaluate`) + links to public `/docs` and Swagger OpenAPI spec.
11. **Security & Governance Band:** Highlights Clerk AuthN, deny-by-default RBAC, SoD, tenant isolation, minor-unit math, `<untrusted_data>` framing, and simulated hackathon actions.
12. **Final Call to Action:** Atmospheric subtle gradient glow with `Launch App` & `Explore Docs`.
13. **Professional Footer:** Multi-column links (Product, Developers, Governance, Legal/Docs), Meero monogram, tagline (*Verify before you act.*), copyright.

## 2. Accessibility & Theme Parity

- Fully accessible without authentication.
- Supports both dark (`#0B0D17`) and light (`#F8FAFC`) themes with WCAG 2.1 AA contrast (`>= 4.5:1`).
- Honors `prefers-reduced-motion` across aurora, pipeline pulse, and monogram animations.
