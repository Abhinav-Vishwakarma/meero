# 22 — Advanced Controls Shell & Admin Suite

## Feature overview
Full management dashboard with collapsible sidebar, Cmd+K palette, unified electric-blue theme, and ← Chat return button.

## Implementation status
**Status:** `WORKING`

Grounded directly in repository inspection and executed automated verification (`@meero/decision-engine` 28/28, `@meero/api` 17/17, `@meero/web` 6/6, clean Next.js 42/42 build).

## User workflow
1. Navigate to `/overview, /records, /policies, /documents, /evidence, /approvals, /exceptions, /workflows, /analytics, /developer, /audit, /model-usage, /members, /settings`.
2. Perform the primary action (view, search, create, submit, verify, or delete).
3. Inspect reactive UI feedback (loading spinner, inline confirmation, or actionable error banner).

## Internal workflow
Frontend components invoke Fastify REST endpoints via `apiFetch` / `apiUpload` / `apiDownload` with TanStack Query caching. Mutations invalidate tenant-scoped query keys cleanly.

## Flow diagram
```mermaid
flowchart LR
  U["User"] --> UI["/overview, /records, /policies, /documents, /evidence, /approvals, /exceptions, /workflows, /analytics, /developer, /audit, /model-usage, /members, /settings"]
  UI --> API["Various /api/v1/*"]
  API --> DB["All 33 tables"]
```

## Sequence diagram
```mermaid
sequenceDiagram
  actor User
  participant UI as Web UI
  participant API as Fastify API
  participant Store as Data / Engine
  User->>UI: Interact with Advanced Controls Shell & Admin Suite
  UI->>API: Various /api/v1/*
  API->>Store: Process (All 33 tables)
  Store-->>API: Result
  API-->>UI: JSON / Event response
```

## Technical implementation
- **Routes / Surface:** `/overview, /records, /policies, /documents, /evidence, /approvals, /exceptions, /workflows, /analytics, /developer, /audit, /model-usage, /members, /settings`
- **Source Files:** `apps/web/src/components/shells.tsx, apps/web/src/lib/navigation-registry.ts`
- **API Endpoints:** `Various /api/v1/*`
- **Storage / Tables:** `All 33 tables`

## Input and output contracts
Validated strictly via shared Zod schemas in `@meero/contracts`. Unknown fields on `.strict()` schemas return HTTP `400 VALIDATION_ERROR`.

## Data persistence
Persisted inside `All 33 tables` (or stateless/client-only where specified).

## AI involvement
**Requirement:** None. Deterministic checks execute with zero generative token usage.

## Security
Role-gated UX hints; backend RBAC remains authoritative.

## Error handling
Returns consistent `ErrorEnvelopeSchema` JSON with `correlationId`, HTTP status (`400`, `401`, `403`, `404`, `409`, `429`, `500`), and actionable UI error banners.

## Manual testing
| Step | User action | Input | Expected UI output | Expected backend output | Expected persisted data | Actual result | Status |
|---:|---|---|---|---|---|---|---|
| 1 | Open `/overview, /records, /policies, /documents, /evidence, /approvals, /exceptions, /workflows, /analytics, /developer, /audit, /model-usage, /members, /settings` | Valid session | Page renders cleanly | `200 OK` | Unchanged | Pending manual browser run | `NOT_RUN` |
| 2 | Execute core action | Valid fictional data | Success / updated state | `200`/`201`/`204` | Persisted per spec | Pending manual browser run | `NOT_RUN` |

## Known limitations
See [`docs/audits/KNOWN_LIMITATIONS.md`](../audits/KNOWN_LIMITATIONS.md) and [`docs/tracking/PROJECT_TRACKER.md`](../tracking/PROJECT_TRACKER.md).
