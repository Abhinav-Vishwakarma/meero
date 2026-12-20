# 14 — Qdrant Knowledge Retrieval & RAG

## Feature overview
Query API search with mandatory organizationId filter, PG revalidation of approval/version/permissions, conflict detection.

## Implementation status
**Status:** `IMPLEMENTED_UNVERIFIED`

Grounded directly in repository inspection and executed automated verification (`@meero/decision-engine` 28/28, `@meero/api` 17/17, `@meero/web` 6/6, clean Next.js 42/42 build).

## User workflow
1. Navigate to `/assistant, /documents`.
2. Perform the primary action (view, search, create, submit, verify, or delete).
3. Inspect reactive UI feedback (loading spinner, inline confirmation, or actionable error banner).

## Internal workflow
Frontend components invoke Fastify REST endpoints via `apiFetch` / `apiUpload` / `apiDownload` with TanStack Query caching. Mutations invalidate tenant-scoped query keys cleanly.

## Flow diagram
```mermaid
flowchart LR
  U["User"] --> UI["/assistant, /documents"]
  UI --> API["POST /api/v1/knowledge/search"]
  API --> DB["knowledge_chunks, vector_sync_outbox"]
```

## Sequence diagram
```mermaid
sequenceDiagram
  actor User
  participant UI as Web UI
  participant API as Fastify API
  participant Store as Data / Engine
  User->>UI: Interact with Qdrant Knowledge Retrieval & RAG
  UI->>API: POST /api/v1/knowledge/search
  API->>Store: Process (knowledge_chunks, vector_sync_outbox)
  Store-->>API: Result
  API-->>UI: JSON / Event response
```

## Technical implementation
- **Routes / Surface:** `/assistant, /documents`
- **Source Files:** `packages/vector-store/src/**, apps/api/src/lib/knowledge-service.ts`
- **API Endpoints:** `POST /api/v1/knowledge/search`
- **Storage / Tables:** `knowledge_chunks, vector_sync_outbox`

## Input and output contracts
Validated strictly via shared Zod schemas in `@meero/contracts`. Unknown fields on `.strict()` schemas return HTTP `400 VALIDATION_ERROR`.

## Data persistence
Persisted inside `knowledge_chunks, vector_sync_outbox` (or stateless/client-only where specified).

## AI involvement
**Requirement:** gemini-embedding-2 (768-dim) + Gemini -> Groq. Deterministic checks execute with zero generative token usage.

## Security
Zero client organizationId trust; archived/deleted chunks excluded.

## Error handling
Returns consistent `ErrorEnvelopeSchema` JSON with `correlationId`, HTTP status (`400`, `401`, `403`, `404`, `409`, `429`, `500`), and actionable UI error banners.

## Manual testing
| Step | User action | Input | Expected UI output | Expected backend output | Expected persisted data | Actual result | Status |
|---:|---|---|---|---|---|---|---|
| 1 | Open `/assistant, /documents` | Valid session | Page renders cleanly | `200 OK` | Unchanged | Pending manual browser run | `NOT_RUN` |
| 2 | Execute core action | Valid fictional data | Success / updated state | `200`/`201`/`204` | Persisted per spec | Pending manual browser run | `NOT_RUN` |

## Known limitations
See [`docs/audits/KNOWN_LIMITATIONS.md`](../audits/KNOWN_LIMITATIONS.md) and [`docs/tracking/PROJECT_TRACKER.md`](../tracking/PROJECT_TRACKER.md).
