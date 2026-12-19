# Page Registry

Authoritative inventory of Meero pages, routes, shells, permissions, states, and priorities.

**Priorities:** `P0` (mandatory hackathon) · `P1` (differentiation) · `P2` (future enterprise)

| Page | Route | Shell | Intended Roles | Permission(s) | Primary Actions | Key States (Load / Empty / Error) | Priority |
|---|---|---|---|---|---|---|---|
| Landing Page | `/` | Public | All | Public | Explore Meero, launch Demo, Sign in, open docs | Static fast render (see `LANDING_PAGE_SPEC.md`) | P0 |
| Overview Dashboard | `/overview` | Management | OWN, ADM, MGR, POL, REV, AUD, DEMO | `audit:read` / mgr | View KPI summary, recent escalations, active policies | Card skeletons, empty, error | P1 |
| Model Usage & Health | `/model-usage` | Management | OWN, ADM, AUD, DEV, DEMO | `audit:read` | Inspect 5-model priority chain quotas, circuit state, latency & fallbacks (`GET /api/v1/metrics`) | Table skeletons, empty, error | P1 |
| Public Docs | `/docs/*` | Public | All | Public | Search guides, API integration docs, examples | Search & fallback | P0 |
| Demo Workspace | `/demo` | Demo | Evaluator, DEMO | Demo session | Run scenario presets, upload fictional evidence, switch demo role, inspect decision | Skeleton, preset picker, safe retry | P0 |
| Employee Assistant | `/assistant` | Conversational | EMP, MGR, OWN, ADM, POL, REV, DEV, DEMO | `request:create` | Start request, attach evidence, answer clarifications, view decision & timeline | Streaming cursor, welcome suggestions, error + retry | P0 |
| Conversation History | `/conversations` | Conversational | Signed-in (scoped) | `request:read` | Search, filter, resume, rename thread | List skeletons, empty prompt CTA, error retry | P0 |
| My Requests | `/requests` | Conversational / Mgmt | Signed-in (scoped) | `request:read` | Filter by status, open decision details | Table skeleton, empty CTA, error retry | P0 |
| My Evidence | `/evidence` | Conversational / Mgmt | Signed-in (scoped) | `evidence:read`, `evidence:upload` | Upload evidence, view verification status & hash | Upload progress, empty upload zone, error | P0 |
| Decision Details | `/decisions/[id]` | Management | Scoped owner, REV, MGR, AUD, OWN, ADM, DEMO | `request:read` | Inspect rationale, citations, timeline, override (if permitted) | Detail skeleton, 404/403 safe state, error | P0 |
| Decision Inbox | `/decisions` | Management | OWN, ADM, MGR, REV, AUD, DEMO | `request:read`, `request:review` | Filter/sort decisions (`TanStack Table`), inspect | Table skeleton, no-match filter reset, error | P1 |
| Approval Inbox | `/approvals` | Management | OWN, ADM, MGR, REV, DEMO | `request:review`, `exception:approve` | Approve, reject, delegate, request info (with justification) | Queue skeleton, "all caught up", error | P1 |
| Policy Management | `/policies` | Management | OWN, ADM, MGR, POL, REV, AUD, DEV, DEMO | `policy:read` | List, filter active/draft/retired policies, create draft | Table skeleton, empty CTA, error | P1 |
| Policy Editor | `/policies/[id]/edit` | Management | OWN, ADM, POL, MGR (draft), DEMO | `policy:create`, `policy:update`, `policy:publish` | Edit structured rules (`RHF + Zod`), preview, publish/retire | Form skeleton, unsaved guard, validation errors | P1 |
| Audit Logs | `/audit` | Management | OWN, ADM, MGR (dept), AUD, DEMO | `audit:read` | Filter immutable timeline by actor/action/date/correlation ID | Row skeleton, empty range, error | P1 |
| Simulation Lab | `/simulations` | Management | OWN, ADM, MGR, POL, REV, DEV, DEMO | `simulation:execute` | Dry-run counterfactual policy/evidence scenarios | Run skeleton, scenario picker, error | P1 |
| Exception Register | `/exceptions` | Management | OWN, ADM, MGR, POL, REV, DEMO | `exception:create`, `exception:approve` | Submit, review, expire exceptions | Table skeleton, empty state, error | P1 |
| Analytics | `/analytics` | Management | OWN, ADM, MGR, AUD, DEMO | `audit:read` | Inspect decision volumes, outcomes, fallback rate (`Recharts`) | Chart skeletons, insufficient-data state, error | P1 |
| Evidence Sources | `/evidence/sources` | Management | OWN, ADM, POL, REV, AUD, DEMO | `evidence:read`, `integration:manage` | Manage authoritative sources & authority rankings | Card skeleton, empty connector CTA, error | P2 |
| Org Settings | `/admin/organization` | Admin | OWN, ADM | `organization:manage` | Configure org name, defaults, approval thresholds | Form skeleton, error | P2 |
| User & Role Mgmt | `/admin/users` | Admin | OWN, ADM | `organization:manage` | Invite members, assign roles/scopes/limits, delegations | Table skeleton, empty, error | P2 |
| AI Agent Mgmt | `/admin/agents` | Admin | OWN, ADM, DEV | `agent:manage` | Manage service accounts, tool allowlists, budgets | Table skeleton, empty, error | P2 |
| Integrations | `/admin/integrations` | Admin | OWN, ADM, DEV | `integration:manage` | Configure external webhooks & connectors | Card skeleton, empty, error | P2 |
| Developer Console | `/developer` | Developer | OWN, ADM, DEV | `agent:manage`, `audit:read` | Manage keys, open Swagger UI, inspect correlation traces | Skeleton, empty keys, error | P2 |
| User Preferences | `/settings/preferences` | Admin | Authenticated | Authenticated | Theme (light/dark/system), reduced motion, notification prefs | Immediate/skeleton, error | P1 |

**Common accessibility requirements across all pages:** semantic landmarks, keyboard navigation, visible focus rings, WCAG AA contrast, labeled controls, `aria-live` announcements for dynamic updates, and `prefers-reduced-motion` support.
