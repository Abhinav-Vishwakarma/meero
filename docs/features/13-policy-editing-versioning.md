# 13 — Policy Editing, Diff & Immutable Versioning

## Feature overview
Plain-language rule diff (e.g. 14 -> 30 days), save new version, publish immutable version, Qdrant sync, FK-safe delete returning 409 when referenced.

## Implementation status
**Status:** `PARTIAL`

Grounded directly in repository inspection and executed automated verification (`@meero/decision-engine` 28/28, `@meero/api` 17/17, `@meero/web` 6/6, clean Next.js 42/42 build).

## User workflow
1. Navigate to `/policies/[id], /assistant (/policy-edit)`.
2. Perform the primary action (view, search, create, submit, verify, or delete).
3. Inspect reactive UI feedback (loading spinner, inline confirmation, or actionable error banner).

## Internal workflow
Frontend components invoke Fastify REST endpoints via `apiFetch` / `apiUpload` / `apiDownload` with TanStack Query caching. Mutations invalidate tenant-scoped query keys cleanly.

## Flow diagram
```mermaid
flowchart LR
  U["User"] --> UI["/policies/[id], /assistant (/policy-edit)"]
  UI --> API["PATCH /api/v1/policies/:id, POST /publish, DELETE /:id"]
  API --> DB["policies, policy_versions, vector_sync_outbox"]
```

## Sequence diagram
```mermaid
sequenceDiagram
  actor User
  participant UI as Web UI
  participant API as Fastify API
  participant Store as Data / Engine
  User->>UI: Interact with Policy Editing, Diff & Immutable Versioning
  UI->>API: PATCH /api/v1/policies/:id, POST /publish, DELETE /:id
  API->>Store: Process (policies, policy_versions, vector_sync_outbox)
  Store-->>API: Result
  API-->>UI: JSON / Event response
```

## Technical implementation
- **Routes / Surface:** `/policies/[id], /assistant (/policy-edit)`
- **Source Files:** `apps/api/src/routes/policies.ts, apps/web/src/components/chat/policy-chat-card.tsx`
- **API Endpoints:** `PATCH /api/v1/policies/:id, POST /publish, DELETE /:id`
- **Storage / Tables:** `policies, policy_versions, vector_sync_outbox`

## Input and output contracts
Validated strictly via shared Zod schemas in `@meero/contracts`. Unknown fields on `.strict()` schemas return HTTP `400 VALIDATION_ERROR`.

## Data persistence
Persisted inside `policies, policy_versions, vector_sync_outbox` (or stateless/client-only where specified).

## AI involvement
**Requirement:** 0-1 calls (NL instructions only). Deterministic checks execute with zero generative token usage.

## Security
Published versions remain immutable; historical decisions stay pinned.

## Error handling
Returns consistent `ErrorEnvelopeSchema` JSON with `correlationId`, HTTP status (`400`, `401`, `403`, `404`, `409`, `429`, `500`), and actionable UI error banners.

## Manual testing
| Step | User action | Input | Expected UI output | Expected backend output | Expected persisted data | Actual result | Status |
|---:|---|---|---|---|---|---|---|
| 1 | Open `/policies/[id], /assistant (/policy-edit)` | Valid session | Page renders cleanly | `200 OK` | Unchanged | Pending manual browser run | `NOT_RUN` |
| 2 | Execute core action | Valid fictional data | Success / updated state | `200`/`201`/`204` | Persisted per spec | Pending manual browser run | `NOT_RUN` |

## Known limitations
See [`docs/audits/KNOWN_LIMITATIONS.md`](../audits/KNOWN_LIMITATIONS.md) and [`docs/tracking/PROJECT_TRACKER.md`](../tracking/PROJECT_TRACKER.md).
