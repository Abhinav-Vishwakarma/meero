# 08 — Company Records Hub (11 Modules)

## Feature overview
Schema-driven CRUD for customers, employees, departments, transactions, exceptions, expenses, vendors, invoices, approvals, leave_balances, access_records.

## Implementation status
**Status:** `IMPLEMENTED_UNVERIFIED`

Grounded directly in repository inspection and executed automated verification (`@meero/decision-engine` 28/28, `@meero/api` 17/17, `@meero/web` 6/6, clean Next.js 42/42 build).

## User workflow
1. Navigate to `/records, /records/[type]`.
2. Perform the primary action (view, search, create, submit, verify, or delete).
3. Inspect reactive UI feedback (loading spinner, inline confirmation, or actionable error banner).

## Internal workflow
Frontend components invoke Fastify REST endpoints via `apiFetch` / `apiUpload` / `apiDownload` with TanStack Query caching. Mutations invalidate tenant-scoped query keys cleanly.

## Flow diagram
```mermaid
flowchart LR
  U["User"] --> UI["/records, /records/[type]"]
  UI --> API["GET/POST/DELETE /api/v1/records/:type"]
  API --> DB["company_records"]
```

## Sequence diagram
```mermaid
sequenceDiagram
  actor User
  participant UI as Web UI
  participant API as Fastify API
  participant Store as Data / Engine
  User->>UI: Interact with Company Records Hub (11 Modules)
  UI->>API: GET/POST/DELETE /api/v1/records/:type
  API->>Store: Process (company_records)
  Store-->>API: Result
  API-->>UI: JSON / Event response
```

## Technical implementation
- **Routes / Surface:** `/records, /records/[type]`
- **Source Files:** `packages/contracts/src/records.ts, packages/database/src/schema/records.ts, apps/api/src/routes/records.ts`
- **API Endpoints:** `GET/POST/DELETE /api/v1/records/:type`
- **Storage / Tables:** `company_records`

## Input and output contracts
Validated strictly via shared Zod schemas in `@meero/contracts`. Unknown fields on `.strict()` schemas return HTTP `400 VALIDATION_ERROR`.

## Data persistence
Persisted inside `company_records` (or stateless/client-only where specified).

## AI involvement
**Requirement:** None (0 AI calls). Deterministic checks execute with zero generative token usage.

## Security
RBAC & tenant-scoped; FK-safe delete with audit event.

## Error handling
Returns consistent `ErrorEnvelopeSchema` JSON with `correlationId`, HTTP status (`400`, `401`, `403`, `404`, `409`, `429`, `500`), and actionable UI error banners.

## Manual testing
| Step | User action | Input | Expected UI output | Expected backend output | Expected persisted data | Actual result | Status |
|---:|---|---|---|---|---|---|---|
| 1 | Open `/records, /records/[type]` | Valid session | Page renders cleanly | `200 OK` | Unchanged | Pending manual browser run | `NOT_RUN` |
| 2 | Execute core action | Valid fictional data | Success / updated state | `200`/`201`/`204` | Persisted per spec | Pending manual browser run | `NOT_RUN` |

## Known limitations
See [`docs/audits/KNOWN_LIMITATIONS.md`](../audits/KNOWN_LIMITATIONS.md) and [`docs/tracking/PROJECT_TRACKER.md`](../tracking/PROJECT_TRACKER.md).
