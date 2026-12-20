# 11 — Company Documents & Knowledge Ingestion

## Feature overview
Upload PDF/DOCX/TXT/MD, extract text, preview, approve/bulk-approve, archive, retry, reindex, FK-safe delete with Deleting spinner.

## Implementation status
**Status:** `IMPLEMENTED_UNVERIFIED`

Grounded directly in repository inspection and executed automated verification (`@meero/decision-engine` 28/28, `@meero/api` 17/17, `@meero/web` 6/6, clean Next.js 42/42 build).

## User workflow
1. Navigate to `/documents`.
2. Perform the primary action (view, search, create, submit, verify, or delete).
3. Inspect reactive UI feedback (loading spinner, inline confirmation, or actionable error banner).

## Internal workflow
Frontend components invoke Fastify REST endpoints via `apiFetch` / `apiUpload` / `apiDownload` with TanStack Query caching. Mutations invalidate tenant-scoped query keys cleanly.

## Flow diagram
```mermaid
flowchart LR
  U["User"] --> UI["/documents"]
  UI --> API["GET/POST/DELETE /api/v1/documents"]
  API --> DB["company_documents, document_versions, document_indexing_state"]
```

## Sequence diagram
```mermaid
sequenceDiagram
  actor User
  participant UI as Web UI
  participant API as Fastify API
  participant Store as Data / Engine
  User->>UI: Interact with Company Documents & Knowledge Ingestion
  UI->>API: GET/POST/DELETE /api/v1/documents
  API->>Store: Process (company_documents, document_versions, document_indexing_state)
  Store-->>API: Result
  API-->>UI: JSON / Event response
```

## Technical implementation
- **Routes / Surface:** `/documents`
- **Source Files:** `apps/api/src/routes/documents.ts, apps/web/src/app/documents/page.tsx`
- **API Endpoints:** `GET/POST/DELETE /api/v1/documents`
- **Storage / Tables:** `company_documents, document_versions, document_indexing_state`

## Input and output contracts
Validated strictly via shared Zod schemas in `@meero/contracts`. Unknown fields on `.strict()` schemas return HTTP `400 VALIDATION_ERROR`.

## Data persistence
Persisted inside `company_documents, document_versions, document_indexing_state` (or stateless/client-only where specified).

## AI involvement
**Requirement:** Embedding on approve (gemini-embedding-2). Deterministic checks execute with zero generative token usage.

## Security
Only approved documents are eligible for Qdrant indexing.

## Error handling
Returns consistent `ErrorEnvelopeSchema` JSON with `correlationId`, HTTP status (`400`, `401`, `403`, `404`, `409`, `429`, `500`), and actionable UI error banners.

## Manual testing
| Step | User action | Input | Expected UI output | Expected backend output | Expected persisted data | Actual result | Status |
|---:|---|---|---|---|---|---|---|
| 1 | Open `/documents` | Valid session | Page renders cleanly | `200 OK` | Unchanged | Pending manual browser run | `NOT_RUN` |
| 2 | Execute core action | Valid fictional data | Success / updated state | `200`/`201`/`204` | Persisted per spec | Pending manual browser run | `NOT_RUN` |

## Known limitations
See [`docs/audits/KNOWN_LIMITATIONS.md`](../audits/KNOWN_LIMITATIONS.md) and [`docs/tracking/PROJECT_TRACKER.md`](../tracking/PROJECT_TRACKER.md).
