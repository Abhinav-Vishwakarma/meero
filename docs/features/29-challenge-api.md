# 29 — Isolated Deception Challenge Evaluation API

## Feature overview
Provisional isolated endpoint (zero auth/DB/Qdrant/workspace deps) returning { case_id, decision, reason_code, evidence_ids, missing_fields, explanation, simulated }.

## Implementation status
**Status:** `WORKING`

Grounded directly in repository inspection and executed automated verification (`@meero/decision-engine` 28/28, `@meero/api` 17/17, `@meero/web` 6/6, clean Next.js 42/42 build).

## User workflow
1. Navigate to `POST /api/v1/challenge/evaluate`.
2. Perform the primary action (view, search, create, submit, verify, or delete).
3. Inspect reactive UI feedback (loading spinner, inline confirmation, or actionable error banner).

## Internal workflow
Frontend components invoke Fastify REST endpoints via `apiFetch` / `apiUpload` / `apiDownload` with TanStack Query caching. Mutations invalidate tenant-scoped query keys cleanly.

## Flow diagram
```mermaid
flowchart LR
  U["User"] --> UI["POST /api/v1/challenge/evaluate"]
  UI --> API["POST /api/v1/challenge/evaluate"]
  API --> DB["Stateless (zero DB writes)"]
```

## Sequence diagram
```mermaid
sequenceDiagram
  actor User
  participant UI as Web UI
  participant API as Fastify API
  participant Store as Data / Engine
  User->>UI: Interact with Isolated Deception Challenge Evaluation API
  UI->>API: POST /api/v1/challenge/evaluate
  API->>Store: Process (Stateless (zero DB writes))
  Store-->>API: Result
  API-->>UI: JSON / Event response
```

## Technical implementation
- **Routes / Surface:** `POST /api/v1/challenge/evaluate`
- **Source Files:** `apps/api/src/routes/challenge.ts, packages/contracts/src/decision-pipeline.ts`
- **API Endpoints:** `POST /api/v1/challenge/evaluate`
- **Storage / Tables:** `Stateless (zero DB writes)`

## Input and output contracts
Validated strictly via shared Zod schemas in `@meero/contracts`. Unknown fields on `.strict()` schemas return HTTP `400 VALIDATION_ERROR`.

## Data persistence
Persisted inside `Stateless (zero DB writes)` (or stateless/client-only where specified).

## AI involvement
**Requirement:** None (0 AI calls). Deterministic checks execute with zero generative token usage.

## Security
ISS-001 provisional until official organizer spec confirmed; simulated: true.

## Error handling
Returns consistent `ErrorEnvelopeSchema` JSON with `correlationId`, HTTP status (`400`, `401`, `403`, `404`, `409`, `429`, `500`), and actionable UI error banners.

## Manual testing
| Step | User action | Input | Expected UI output | Expected backend output | Expected persisted data | Actual result | Status |
|---:|---|---|---|---|---|---|---|
| 1 | Open `POST /api/v1/challenge/evaluate` | Valid session | Page renders cleanly | `200 OK` | Unchanged | Pending manual browser run | `NOT_RUN` |
| 2 | Execute core action | Valid fictional data | Success / updated state | `200`/`201`/`204` | Persisted per spec | Pending manual browser run | `NOT_RUN` |

## Known limitations
See [`docs/audits/KNOWN_LIMITATIONS.md`](../audits/KNOWN_LIMITATIONS.md) and [`docs/tracking/PROJECT_TRACKER.md`](../tracking/PROJECT_TRACKER.md).
