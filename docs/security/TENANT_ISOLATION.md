# Tenant Isolation

Every organization in Meero is a strict security boundary. Zero cross-tenant reads, writes, cache hits, file accesses, or AI retrieval are permitted.

## 1. Enforcement Layers

| Layer | Control |
|---|---|
| **Request Context** | Resolve `organizationId` strictly from verified Clerk membership or service-account binding in DB — never blindly accept client body/query `orgId`. |
| **PostgreSQL / Drizzle** | Every tenant-owned table has `organization_id UUID NOT NULL`. Every repository method requires `organizationId` as a mandatory parameter. Enable PostgreSQL Row-Level Security (RLS) on tenant tables as defense-in-depth where supported by the connection pooling model, and verify with integration tests. |
| **Upstash Redis** | All cache, rate-limit, and lock keys MUST be prefixed `org:{organizationId}:{namespace}:{key}`. Invalidate on policy, permission, or evidence updates. |
| **Blomp S3 Storage** | All object keys follow `org/{organizationId}/{evidenceItemId}/{versionId}/{safeUuid}`. Never construct object keys from raw user input. |
| **AI / Evidence Retrieval** | Vector/keyword/record retrieval queries MUST filter by `organization_id` *before* content reaches the model context window. |
| **Frontend Cache** | All TanStack Query keys start with `['org', organizationId, ...]`. Call `queryClient.clear()` and reset ephemeral Zustand stores on logout and org switch. |
| **Isolated Demo Org** | Demo records carry `is_demo = true` in a dedicated fictional organization. Demo Superuser queries cannot cross into `is_demo = false` organizations. |

## 2. Verification Requirements

Every Phase touching data/storage/retrieval must include automated negative cross-tenant tests:
- Org A user attempts to read/update/delete Org B policy, decision, evidence, approval, or conversation → `403` or `404` (never leaking existence if restricted).
- Org A user attempts to open Org B SSE stream → `403` / `404`.
- Org A request cannot retrieve Org B evidence during AI decision evaluation.
- Redis cache key for Org A cannot serve Org B response.
- Demo Superuser attempts to call non-demo org or admin endpoint → `403`.
