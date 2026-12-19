# Permission Matrix

Authoritative `role × permission/resource` matrix for Meero. Backend enforcement lives in `packages/authorization`. Frontend checks are UX-only.

**Role abbreviations:**
- **PSA:** Platform Super Admin (platform ops only; no casual tenant data peeking without audited break-glass)
- **OWN:** Organization Owner
- **ADM:** Organization Admin
- **MGR:** Department Manager
- **POL:** Policy Manager
- **REV:** Reviewer
- **EMP:** Employee
- **AUD:** Auditor
- **DEV:** Developer
- **AGT:** AI Agent / Service Account (strictly scoped by `allowed_tools`)
- **DEMO:** Demo Superuser (**isolated fictional demo org only**)

**Scope legend:** `A` = Org-wide · `D` = Department · `O` = Own · `L` = Scoped by limit/allowlist · `—` = Denied

## 1. Permission Matrix

| Permission | PSA | OWN | ADM | MGR | POL | REV | EMP | AUD | DEV | AGT | DEMO |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `policy:read` | — | A | A | A | A | A | A (active) | A | A | L | A (demo) |
| `policy:create` | — | A | A | D (draft) | A | — | — | — | — | — | A (demo) |
| `policy:update` | — | A | A | D (draft) | A | — | — | — | — | — | A (demo) |
| `policy:publish` | — | A | A | — | A (SoD) | — | — | — | — | — | A (demo) |
| `policy:retire` | — | A | A | — | A | — | — | — | — | — | A (demo) |
| `request:create` | — | A | A | D | A | A | O | — | O | L | A (demo) |
| `request:read` | — | A | A | D | A | A | O | A | O | L | A (demo) |
| `request:review` | — | A | A | D | — | L | — | — | — | — | A (demo) |
| `decision:override` | — | A (SoD) | A (SoD) | D (L, SoD) | — | L (SoD) | — | — | — | — | A (demo, SoD) |
| `evidence:upload` | — | A | A | D | A | A | O | — | O | L | A (demo) |
| `evidence:read` | — | A | A | D | A | A | O | A | O | L | A (demo) |
| `evidence:verify` | — | A | A | D | — | L | — | — | — | L | A (demo) |
| `exception:create` | — | A | A | D | A | A | O | — | — | — | A (demo) |
| `exception:approve` | — | A (SoD) | A (SoD) | D (L, SoD) | — | L (SoD) | — | — | — | — | A (demo, SoD) |
| `audit:read` | — | A | A | D | A | — | — | A | L (API) | — | A (demo) |
| `organization:manage` | L (lifecycle) | A | A | — | — | — | — | — | — | — | — (demo config only) |
| `integration:manage` | — | A | A | — | — | — | — | — | L | — | — |
| `agent:manage` | — | A | A | — | — | — | — | — | L | — | A (demo) |
| `simulation:execute` | — | A | A | D | A | A | O | — | A | L | A (demo) |

## 2. Page & Route Access Matrix

| Page / Resource | Route | Required Permission(s) | Allowed Roles |
|---|---|---|---|
| Landing / Auth | `/`, `/sign-in`, `/sign-up` | Public | All |
| Public Docs (Fumadocs) | `/docs/*` (web) | Public (non-confidential) | All |
| Demo Workspace | `/demo` | Demo org session | DEMO (isolated demo org) |
| Employee Assistant | `/assistant` | `request:create` | OWN, ADM, MGR, POL, REV, EMP, DEV, DEMO |
| Conversation History | `/conversations` | `request:read` | Same as above (scoped) |
| My Requests | `/requests` | `request:read` | Same as above (scoped) |
| My Evidence | `/evidence` | `evidence:read`, `evidence:upload` | Same as above (scoped) |
| Decision Inbox | `/decisions` | `request:read`, `request:review` | OWN, ADM, MGR, REV, AUD (RO), DEMO |
| Decision Details | `/decisions/[id]` | `request:read` | Scoped owner or reviewer/auditor |
| Policy Management | `/policies` | `policy:read` | OWN, ADM, MGR, POL, REV, AUD, DEV, DEMO |
| Policy Editor | `/policies/[id]/edit` | `policy:create` / `policy:update` | OWN, ADM, POL, MGR (dept draft), DEMO |
| Evidence Sources | `/evidence/sources` | `evidence:read`, `integration:manage` | OWN, ADM, POL, REV, AUD, DEMO |
| Exception Register | `/exceptions` | `exception:create` / `exception:approve` | OWN, ADM, MGR, POL, REV, DEMO |
| Approval Inbox | `/approvals` | `request:review` / `exception:approve` | OWN, ADM, MGR, REV, DEMO |
| Simulation Lab | `/simulations` | `simulation:execute` | OWN, ADM, MGR, POL, REV, DEV, DEMO |
| Analytics | `/analytics` | `audit:read` (or MGR dept) | OWN, ADM, MGR, AUD, DEMO |
| Audit Logs | `/audit` | `audit:read` | OWN, ADM, MGR (dept), AUD, DEMO |
| Org Settings | `/admin/organization` | `organization:manage` | OWN, ADM |
| Users & Roles | `/admin/users` | `organization:manage` | OWN, ADM |
| AI Agent Management | `/admin/agents` | `agent:manage` | OWN, ADM, DEV |
| Integrations | `/admin/integrations` | `integration:manage` | OWN, ADM, DEV |
| Developer Console | `/developer` | `agent:manage` / `audit:read` | OWN, ADM, DEV |
| User Preferences | `/settings/preferences` | Authenticated | All signed-in users |
