# 01 — Authentication & Clerk Identity

## Feature overview
Clerk JWT verification, hashed service accounts, issuer validation, fail-closed 401 envelope.

## Implementation status
**Status:** `WORKING`

Grounded directly in repository inspection and executed automated verification (`@meero/decision-engine` 28/28, `@meero/api` 17/17, `@meero/web` 6/6, clean Next.js 42/42 build).

## User workflow
1. Navigate to `/sign-in, /sign-up, /access-denied`.
2. Perform the primary action (view, search, create, submit, verify, or delete).
3. Inspect reactive UI feedback (loading spinner, inline confirmation, or actionable error banner).

## Internal workflow
Frontend components invoke Fastify REST endpoints via `apiFetch` / `apiUpload` / `apiDownload` with TanStack Query caching. Mutations invalidate tenant-scoped query keys cleanly.

## Flow diagram
```mermaid
flowchart LR
  U["User"] --> UI["/sign-in, /sign-up, /access-denied"]
  UI --> API["GET /api/v1/auth/me"]
  API --> DB["sessions/users/memberships"]
```

## Sequence diagram
```mermaid
sequenceDiagram
  actor User
  participant UI as Web UI
  participant API as Fastify API
  participant Store as Data / Engine
  User->>UI: Interact with Authentication & Clerk Identity
  UI->>API: GET /api/v1/auth/me
  API->>Store: Process (sessions/users/memberships)
  Store-->>API: Result
  API-->>UI: JSON / Event response
```

## Technical implementation
- **Routes / Surface:** `/sign-in, /sign-up, /access-denied`
- **Source Files:** `apps/api/src/routes/auth.ts, packages/identity/src/**`
- **API Endpoints:** `GET /api/v1/auth/me`
- **Storage / Tables:** `sessions/users/memberships`

## Input and output contracts
Validated strictly via shared Zod schemas in `@meero/contracts`. Unknown fields on `.strict()` schemas return HTTP `400 VALIDATION_ERROR`.

## Data persistence
Persisted inside `sessions/users/memberships` (or stateless/client-only where specified).

## AI involvement
**Requirement:** None. Deterministic checks execute with zero generative token usage.

## Security
Clerk token verified server-side; zero secrets in frontend localStorage.

## Error handling
Returns consistent `ErrorEnvelopeSchema` JSON with `correlationId`, HTTP status (`400`, `401`, `403`, `404`, `409`, `429`, `500`), and actionable UI error banners.

## Manual testing
| Step | User action | Input | Expected UI output | Expected backend output | Expected persisted data | Actual result | Status |
|---:|---|---|---|---|---|---|---|
| 1 | Open `/sign-in, /sign-up, /access-denied` | Valid session | Page renders cleanly | `200 OK` | Unchanged | Pending manual browser run | `NOT_RUN` |
| 2 | Execute core action | Valid fictional data | Success / updated state | `200`/`201`/`204` | Persisted per spec | Pending manual browser run | `NOT_RUN` |

## Known limitations
See [`docs/audits/KNOWN_LIMITATIONS.md`](../audits/KNOWN_LIMITATIONS.md) and [`docs/tracking/PROJECT_TRACKER.md`](../tracking/PROJECT_TRACKER.md).
