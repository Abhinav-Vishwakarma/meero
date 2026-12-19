# Application Layout & Shells

Meero provides **six reusable application shells**. Pages must compose one of these shells rather than inventing bespoke chrome.

## 1. Six Reusable Shells

| Shell | Used By | Structure & Behavior |
|---|---|---|
| **1. Public Landing & Auth Shell** | `/`, `/sign-in`, `/sign-up`, public Fumadocs `/docs/*` | Clean top nav with Meero logo, theme toggle, sign-in/demo CTA; spacious content area; minimal footer. |
| **2. Employee Conversational Shell** | `/assistant`, `/conversations`, `/requests`, `/evidence` | Gemini-inspired layout: collapsible conversation sidebar (history, new request, quick links) + centered fluid chat canvas + floating bottom composer with attachment button + optional right-side expandable Agent Activity / Evidence drawer. |
| **3. Management Dashboard Shell** | `/decisions`, `/decisions/[id]`, `/policies`, `/policies/[id]/edit`, `/evidence/sources`, `/exceptions`, `/approvals`, `/simulations`, `/analytics`, `/audit` | Calm, high-readability enterprise sidebar + compact top bar (org indicator, search, notifications, theme toggle, user menu) + full-width workspace with page header, URL-synced filters, and tables/cards. |
| **4. Organization Administration Shell** | `/admin/organization`, `/admin/users`, `/admin/agents`, `/admin/integrations`, `/settings/preferences` | Structured settings navigation rail + single-column focused forms (`React Hook Form + Zod`) with clear danger zones and audit notices. |
| **5. Developer Console Shell** | `/developer` | Monospace-friendly API keys/service accounts, Swagger link, webhook tester, run trace inspector, and integration docs links. |
| **6. Isolated Hackathon Demo Shell** | `/demo` | Visually distinct banner clearly marking **"Isolated Demo Workspace — Fictional Data & Simulated Actions"**, built-in role switcher (demo org only), quick adversarial scenario presets, and side-by-side chat + live decision/activity inspector. |

## 2. Responsive Behavior

- **Desktop (`>= 1024px`):** Persistent collapsible sidebar; optional right inspector drawer in conversational/demo shells.
- **Tablet (`768–1023px`):** Collapsible icon rail or slide-over sidebar; stacked inspector below primary content when needed.
- **Mobile (`< 768px`):** Top bar with drawer trigger; floating composer pinned safely above viewport inset; data tables switch to horizontal scroll or compact stacked cards.

## 3. Navigation & Progressive Disclosure

- Show navigation items based on effective permissions (remember: UX hint only; backend enforces authz).
- Keep primary navigation concise; push advanced metadata (policy diffs, raw JSON, trace IDs) into expandable drawers, tabs, or detail views.
- Maintain consistent keyboard shortcuts (e.g., focus composer, toggle sidebar, `Esc` to close drawers/modals).
