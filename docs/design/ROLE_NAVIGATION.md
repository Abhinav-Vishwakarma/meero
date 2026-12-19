# Role-Based Navigation Registry Specification

This document defines Meero's centralized, permission-aware navigation structure. Implementation lives in `apps/web/src/lib/navigation-registry.ts` (Phase B+D).

> **Security invariant:** Navigation visibility is a **UX hint only**. Backend authorization (`@meero/authorization`) remains strictly authoritative on every REST and SSE endpoint.

## 1. Navigation Groups & Access Rules

**Role abbreviations:** `EMP` (Employee), `MGR` (Dept Manager), `POL` (Policy Manager), `REV` (Reviewer), `AUD` (Auditor), `DEV` (Developer), `OWN`/`ADM` (Org Owner/Admin), `DEMO` (Isolated Demo Superuser), `PSA` (Platform Super Admin), `AGT` (Service Account — non-interactive API-only).

| Group | Item | Route | Required Permission | EMP | MGR | POL | REV | AUD | DEV | OWN/ADM | DEMO |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **Workspace** | Assistant | `/assistant` | `request:create` | ● | ● | ● | ● | — | ● | ● | ● |
| **Workspace** | Conversations | `/conversations` | `request:read` | ● | ● | ● | ● | ● | ● | ● | ● |
| **Workspace** | My Requests | `/requests` | `request:read` | ● | ● | ● | ● | — | ● | ● | ● |
| **Workspace** | My Evidence | `/evidence` | `evidence:read` | ● | ● | ● | ● | — | ● | ● | ● |
| **Workspace** | Policy Library | `/policies` | `policy:read` | ● | ● | ● | ● | ● | ● | ● | ● |
| **Workspace** | Demo Workspace | `/demo` | Demo org session | — | — | — | — | — | — | — | ● |
| **Governance** | Overview | `/overview` | `audit:read` / mgr | — | ● | ● | ● | ● | — | ● | ● |
| **Governance** | Decisions | `/decisions` | `request:read` | — | ● | ● | ● | ● | — | ● | ● |
| **Governance** | Approvals | `/approvals` | `request:review` | — | ● | — | ● | — | — | ● | ● |
| **Governance** | Policy Editor | `/policies/[id]/edit` | `policy:update` | — | D | ● | — | — | — | ● | ● |
| **Governance** | Evidence Sources | `/evidence/sources` | `evidence:read` | — | — | ● | ● | ● | — | ● | ● |
| **Governance** | Exceptions | `/exceptions` | `exception:create`/`approve` | ● | ● | ● | ● | — | — | ● | ● |
| **Governance** | Workflows | `/workflows` | `policy:update` | — | — | ● | — | — | — | ● | ● |
| **Governance** | Simulation Lab | `/simulations` | `simulation:execute` | ● | ● | ● | ● | — | ● | ● | ● |
| **Observability** | Analytics | `/analytics` | `audit:read` | — | ● | — | — | ● | — | ● | ● |
| **Observability** | Model Usage & Health | `/model-usage` | `audit:read` | — | — | — | — | ● | ● | ● | ● |
| **Observability** | Audit Logs | `/audit` | `audit:read` | — | D | ● | — | ● | L | ● | ● |
| **Admin** | Members & Depts | `/admin/users` | `organization:manage` | — | — | — | — | — | — | ● | — |
| **Admin** | AI Agents | `/admin/agents` | `agent:manage` | — | — | — | — | — | ● | ● | ● |
| **Admin** | Integrations | `/admin/integrations` | `integration:manage` | — | — | — | — | — | ● | ● | — |
| **Admin** | Org Settings | `/admin/organization` | `organization:manage` | — | — | — | — | — | — | ● | — |
| **Developer** | Developer Console | `/developer` | `agent:manage` | — | — | — | — | — | ● | ● | — |
| **Account** | Preferences | `/settings/preferences` | Authenticated | ● | ● | ● | ● | ● | ● | ● | ● |

**Legend:** `●` Allowed · `D` Department scope · `L` Limited API scope · `—` Hidden. `PSA` accesses platform lifecycle controls only; `DEMO` is hard-locked to `is_demo = true`.

## 2. Shell Navigation Rules

- **Desktop:** Animated collapsible sidebar supporting **expanded** (`256px`) and **icon-only** (`64px`) modes with tooltips on collapsed items.
- **Persistence:** Persist **only** the non-sensitive `sidebarCollapsed` boolean in `localStorage`.
- **Mobile (`< 768px`):** Slide-over navigation drawer triggered from header.
- **Command palette (`Cmd/Ctrl + K`):** Searches permitted routes and actions only.
- **No dev-only copy:** Never display internal implementation notes (e.g., *"UX hint only"*) in production-facing sidebars.
