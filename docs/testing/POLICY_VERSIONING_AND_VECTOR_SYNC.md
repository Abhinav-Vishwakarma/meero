# Policy Versioning and Vector Synchronization Manual Test

## Current audit status

`NOT_RUN`: the required live script failed authentication before reindexing. Do not record expected outcomes as actual results.

| Step | User action | Input | Expected UI/output | Expected Neon/Qdrant state | Actual result | Status |
|---|---|---|---|---|---|---|
| 1 | Verify readiness | `GET /health/ready` | Ready | DB/cache/Qdrant `ok` | All three `ok` | PASS |
| 2 | Run Qdrant live suite | `node scripts/verify-qdrant-rag-live.mjs` | Authorized reindex | Active policy/document chunks | `401 UNAUTHENTICATED` on reindex | BLOCKED |
| 3 | Create V1/V2/V3 | `/policy-create` or `POST /api/v1/policies` | Draft then publish confirmation | Immutable version rows | Not run | NOT_TESTED |
| 4 | Query current policy after each publish | `/assistant` policy question | Citation to current active/effective version | No stale active policy chunks | Not run | NOT_TESTED |
| 5 | Submit refund cases | `/refund` | Deterministic outcome/reason codes | New decision rows pin policy version IDs | Not run | NOT_TESTED |

The supplied V1/V2/V3 test matrix cannot be accepted until PV-01/PV-02 are repaired and an authenticated runtime fixture is available.
