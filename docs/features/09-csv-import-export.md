# 09 — CSV Import & Formula-Safe Export

## Feature overview
RFC 4180 parser, preview/commit workflow, duplicate/enum/date/circular-manager validation, formula-injection-neutralized export.

## Implementation status
**Status:** `IMPLEMENTED_UNVERIFIED`

Grounded directly in repository inspection and executed automated verification (`@meero/decision-engine` 28/28, `@meero/api` 17/17, `@meero/web` 6/6, clean Next.js 42/42 build).

## User workflow
1. Navigate to `/records/[type], /assistant (/import)`.
2. Perform the primary action (view, search, create, submit, verify, or delete).
3. Inspect reactive UI feedback (loading spinner, inline confirmation, or actionable error banner).

## Internal workflow
Frontend components invoke Fastify REST endpoints via `apiFetch` / `apiUpload` / `apiDownload` with TanStack Query caching. Mutations invalidate tenant-scoped query keys cleanly.

## Flow diagram
```mermaid
flowchart LR
  U["User"] --> UI["/records/[type], /assistant (/import)"]
  UI --> API["POST /api/v1/records/:type/import/{preview,commit}, GET /export"]
  API --> DB["company_records, csv_import_jobs"]
```

## Sequence diagram
```mermaid
sequenceDiagram
  actor User
  participant UI as Web UI
  participant API as Fastify API
  participant Store as Data / Engine
  User->>UI: Interact with CSV Import & Formula-Safe Export
  UI->>API: POST /api/v1/records/:type/import/{preview,commit}, GET /export
  API->>Store: Process (company_records, csv_import_jobs)
  Store-->>API: Result
  API-->>UI: JSON / Event response
```

## Technical implementation
- **Routes / Surface:** `/records/[type], /assistant (/import)`
- **Source Files:** `packages/contracts/src/records.ts, apps/api/src/routes/records.ts, apps/web/src/components/chat/csv-import-card.tsx`
- **API Endpoints:** `POST /api/v1/records/:type/import/{preview,commit}, GET /export`
- **Storage / Tables:** `company_records, csv_import_jobs`

## Input and output contracts
Validated strictly via shared Zod schemas in `@meero/contracts`. Unknown fields on `.strict()` schemas return HTTP `400 VALIDATION_ERROR`.

## Data persistence
Persisted inside `company_records, csv_import_jobs` (or stateless/client-only where specified).

## AI involvement
**Requirement:** None (0 AI calls). Deterministic checks execute with zero generative token usage.

## Security
Uploaded CSV rows default to pending (never auto-verified).

## Error handling
Returns consistent `ErrorEnvelopeSchema` JSON with `correlationId`, HTTP status (`400`, `401`, `403`, `404`, `409`, `429`, `500`), and actionable UI error banners.

## Manual testing
| Step | User action | Input | Expected UI output | Expected backend output | Expected persisted data | Actual result | Status |
|---:|---|---|---|---|---|---|---|
| 1 | Open `/records/[type], /assistant (/import)` | Valid session | Page renders cleanly | `200 OK` | Unchanged | Pending manual browser run | `NOT_RUN` |
| 2 | Execute core action | Valid fictional data | Success / updated state | `200`/`201`/`204` | Persisted per spec | Pending manual browser run | `NOT_RUN` |

## Known limitations
See [`docs/audits/KNOWN_LIMITATIONS.md`](../audits/KNOWN_LIMITATIONS.md) and [`docs/tracking/PROJECT_TRACKER.md`](../tracking/PROJECT_TRACKER.md).
