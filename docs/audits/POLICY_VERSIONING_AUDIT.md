# Policy Versioning and Vector Synchronization Audit

- **Date:** 2026-12-20
- **Scope:** Policy routes, PostgreSQL policy/version records, Qdrant synchronization, knowledge retrieval, and deterministic conversation evaluation.
- **Method:** Source inspection plus attempted live Qdrant verification. No application logic was changed.

## Evidence and classification

| Question | Result | Evidence |
|---|---|---|
| Uploaded policies automatically vectorized | `PARTIAL` | Approved company documents are indexed in `apps/api/src/routes/documents.ts`; policy documents are not converted to executable policies automatically. |
| Manually created policies automatically vectorized | `PARTIAL` | `POST /policies/:id/publish` calls `indexPolicyVersion`, but catches indexing errors and still publishes (`apps/api/src/routes/policies.ts`). |
| Updated policies automatically reindexed | `PARTIAL` | Publishing a new version invokes indexing and `indexSourceVersion` deactivates prior chunks/deletes prior Qdrant points (`apps/api/src/lib/knowledge-service.ts`). Failure is not surfaced as a failed publish. |
| Previous vectors excluded from current retrieval | `PARTIAL` | Normal reindex marks old PostgreSQL chunks inactive and retrieval filters inactive chunks. Retrieval does not independently verify a policy chunk is the policy's current active version. |
| Removed rules excluded from executable policy | `VERIFIED` (inspection) | Evaluation loads `policies.activeVersionId` and that version's `rulesJson` in `apps/api/src/routes/conversations.ts`. |
| Chat follows latest applicable policy | `BROKEN` | Knowledge retrieval accepts any active policy chunk, without comparing `knowledge_chunks.version_id` with `policies.active_version_id`; a stale active chunk can be cited. |
| Decision engine follows latest active version | `PARTIAL` | It follows `activeVersionId`, but does not filter `effectiveFrom`/`effectiveTo`. Future-dated active versions would apply immediately. |
| Historical decisions preserved | `PARTIAL` | Decision rows persist policy-version IDs, but historical reopening was not runtime-tested. |
| Draft/future/retired handling | `PARTIAL` | Draft policies are not selected; retire deactivates knowledge. Future/expiration controls are not enforced or exposed by the policy API. |
| Index failures safely handled | `BROKEN` | Index failures update indexing state but publication swallows the result and returns an active policy. No background outbox worker retries failed vector events. |
| Cache invalidated after publication | `MISSING` | No policy-publication cache invalidation or client query invalidation was found. |

## Live evidence

`node scripts/verify-qdrant-rag-live.mjs` reached `/health/ready` successfully (`db`, `cache`, and `qdrant` all `ok`), then failed at `POST /api/v1/knowledge/reindex` with `401 UNAUTHENTICATED`. The script uses the documented demo headers, so this runtime path is currently not executable against the running API. No policy-version scenario was marked verified.

## Findings

| ID | Severity | Finding | Source / reproduction | Recommended fix |
|---|---|---|---|---|
| PV-01 | P0 | Current knowledge retrieval does not authoritative-revalidate each policy citation against `policies.activeVersionId`, status, and effective window. | `apps/api/src/lib/knowledge-service.ts` accepts active chunks only. Publish V1, then V2; induce/simulate incomplete synchronization and query policy knowledge. | Join/revalidate policy chunks with policy row and active version at retrieval time; retain historical only on explicit historical requests. |
| PV-02 | P0 | Future-effective/expired policy versions can govern immediately. | `apps/api/src/routes/conversations.ts` loads all `status=active` policies and uses their active version; no date predicate. | Add effective-window resolution to the shared policy resolver and use it for chat, decisions, and RAG. |
| PV-03 | High | Indexing errors do not block or visibly qualify publication. | `apps/api/src/routes/policies.ts` catches `indexPolicyVersion` errors. | Return accurate indexing state; run a durable outbox worker with bounded retry and UI status. Keep deterministic evaluation independent of RAG. |
| PV-04 | High | Policy-version schema lacks explicit supersedes reference, content hash, source document reference, and per-version indexing state. | `packages/database/src/schema/governance.ts`; indexing state is keyed by policy rather than version. | Add additive version metadata/indexing records before claiming full policy lineage. |
| PV-05 | High | Live Qdrant test fixture cannot authenticate with the advertised demo header. | `scripts/verify-qdrant-rag-live.mjs` returned 401. | Reconcile running API configuration with the supported demo authentication path or use an approved Clerk test token. |

## Proposed repair sequence (approval required)

1. Create one shared authoritative policy resolver with status, scope, effective-window, and active-version checks.
2. Revalidate policy retrieval citations against that resolver; never let vector metadata establish authority.
3. Make indexing state version-specific and process `vector_sync_outbox` durably with retries.
4. Expose accurate publication/index state, invalidate policy/knowledge queries, and add V1/V2/V3 regression fixtures.
5. Restore a supported authenticated live verification path, then execute the supplied three-version matrix.
