# API Contracts, Swagger & Versioning

Meero exposes REST APIs and Server-Sent Events (SSE) from `apps/api` (Fastify + TypeScript strict mode). All request/response schemas are defined in `packages/contracts` using Zod.

## 1. Versioning & Base Paths

- Standard platform API: `/api/v1/...`
- Health checks: `/health/live`, `/health/ready` (unauthenticated, no sensitive details).
- Interactive API docs (Swagger): `/docs` (OpenAPI JSON at `/docs/openapi.json`) powered by **`@fastify/swagger`** and **`@fastify/swagger-ui`**. (Replaces Scalar.)
  - Public API references are synced into Fumadocs.
  - Internal/administrative Swagger tags and routes MUST be gated behind appropriate auth or disabled in public production builds.
- **Hackathon evaluation endpoint:** Isolated route path matching the organizer's exact contract (see Section 6).

## 2. Standard HTTP Conventions

- **Status semantics:** `200 OK`, `201 Created`, `202 Accepted` (async run started), `204 No Content`, `400 Bad Request` (validation), `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict` (idempotency/state conflict), `413 Payload Too Large`, `422 Unprocessable Entity` (domain rule failure), `429 Too Many Requests`, `500 Internal Server Error`, `502`/`503`/`504` (upstream provider).
- **Correlation IDs:** Accept `X-Request-Id` (validated UUID/token) or generate one per request. Return `X-Request-Id` on every response and include it in Pino logs, DB runs, and error bodies.
- **Idempotency:** Mutating endpoints for requests, decisions, approvals, and uploads accept `Idempotency-Key` (stored scoped to `(organization_id, key)` with TTL).
- **Pagination:** Cursor-based for feeds/logs (`?cursor=...&limit=25`, max `100`). Offset-based only for small bounded admin lists.
- **Filtering & sorting:** Allowlisted query params validated with Zod; never interpolate sort fields directly into SQL.
- **Rate limits & sizes:** Enforced via Upstash Redis per org/actor/IP; JSON body limit default `1 MB`; file uploads handled via bounded multipart streaming per `docs/security/FILE_SECURITY.md`.
- **Timeouts:** Explicit timeouts on HTTP server, DB queries, AI model gateway, and external adapters.

## 3. Standard Error Envelope (Platform APIs)

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request payload failed validation.",
    "correlationId": "req_01J...",
    "details": [
      { "path": "amountMinor", "message": "Must be a positive integer." }
    ]
  }
}
```

Rules:
- Stable uppercase `code` enum in `packages/contracts`.
- Safe, user-facing `message`. Never return stack traces, SQL fragments, env names, or provider keys.
- See [`../engineering/ERROR_HANDLING.md`](../engineering/ERROR_HANDLING.md) for the full error taxonomy.

## 4. Core Resource Groups (`/api/v1`)

| Prefix | Purpose | Primary Permissions |
|---|---|---|
| `/auth/me` | Current actor, org membership, effective permissions (UX hint only) | Authenticated |
| `/demo/*` | Isolated fictional demo workspace operations | `Demo Superuser` (demo org only) |
| `/conversations/*` | Threads, typed messages, streaming turn start | `request:read`, `request:create` |
| `/runs/*` | Agent run status, SSE stream (`/runs/:id/events`), cancellation | `request:read`, `request:create` |
| `/requests/*` | Submitted decision requests & history | `request:read`, `request:create`, `request:review` |
| `/evidence/*` | Upload, metadata, verification, authorized download URL | `evidence:upload`, `evidence:read`, `evidence:verify` |
| `/decisions/*` | Decision records, explanations, human overrides | `request:read`, `decision:override` |
| `/approvals/*` | Pending approvals, approve/reject/delegate actions | `exception:approve`, `request:review` |
| `/policies/*` | Policy drafts, versions, publish/retire | `policy:read`, `policy:create`, `policy:update`, `policy:publish`, `policy:retire` |
| `/exceptions/*` | Exception register & approvals | `exception:create`, `exception:approve` |
| `/simulations/*` | Dry-run action simulation lab | `simulation:execute` |
| `/audit/*` | Immutable audit timeline & exports | `audit:read` |
| `/org/*` | Org settings, departments, members, roles, delegations | `organization:manage` |
| `/agents/*` | AI agent service accounts & tool allowlists | `agent:manage` |
| `/integrations/*` | External connector configuration | `integration:manage` |
| `/analytics/*` | Summary metrics & Recharts datasets | `audit:read` or scoped manager role |

Every route must declare its Zod schemas (params, query, body, response), OpenAPI tags/summary/examples, required permission, and tenant-scope check.

## 5. Swagger / OpenAPI Requirements

- Use `@fastify/swagger` to emit OpenAPI 3.1 directly from Zod-converted JSON schemas.
- Include realistic **fictional** request and response examples for every endpoint.
- Document authentication headers, error codes, and rate-limit headers.
- Do not duplicate OpenAPI specs by hand in separate YAML files.

## 6. Hackathon Deception-Challenge API Isolation

The automated hackathon evaluation endpoint has strict compatibility rules:

1. **Isolated module & route:** Keep it independent from Clerk auth middleware, Upstash rate-limit blocks that could reject evaluator bursts, and unrelated UI state.
2. **Exact contract:** Match the organizer's exact input and output JSON shape. **Do not** add extra response fields, wrapper envelopes, or unrequested auth headers.
3. **Allowed decisions:** Strictly one of `approve`, `reject`, `request_info`, `escalate`.
4. **Simulated actions only:** Never perform real external side effects.
5. **Validated output:** Parse output through the exact Zod contract schema before returning.
6. **Placeholder note:** Confirm the exact organizer endpoint path and payload field names before implementing Phase 2 and update this section + `docs/product/HACKATHON_SCOPE.md`.
