# Error Handling Rules

## 1. Error Categories

Distinguish five explicit error classes with stable uppercase error codes (`packages/contracts`):

| Category | HTTP Status | Example Codes | Client Exposure |
|---|---|---|---|
| **Validation** | `400` | `VALIDATION_ERROR`, `INVALID_QUERY`, `UNSUPPORTED_FILE_TYPE` | Field-level safe paths & messages |
| **AuthN / AuthZ** | `401` / `403` | `UNAUTHENTICATED`, `FORBIDDEN`, `TENANT_MISMATCH`, `SELF_APPROVAL_DENIED` | Safe generic message (never leak sensitive existence) |
| **Domain / Business Rule** | `409` / `422` | `POLICY_CONFLICT`, `APPROVAL_EXPIRED`, `MISSING_EVIDENCE`, `IDEMPOTENCY_CONFLICT` | Actionable safe explanation |
| **Infrastructure** | `500` / `503` | `DATABASE_ERROR`, `STORAGE_ERROR`, `CACHE_UNAVAILABLE` | Generic safe message + `correlationId` |
| **AI Provider** | `502` / `503` / `504` | `AI_RATE_LIMITED`, `AI_TIMEOUT`, `AI_INVALID_OUTPUT`, `AI_BUDGET_EXCEEDED` | Safe message + fallback telemetry internally |

## 2. Rules

- **Never swallow errors:** No empty `catch {}` blocks. Log with context or rethrow typed domain errors.
- **No internal leaks:** Never return stack traces, SQL queries, env variable names, internal hosts, or provider keys to clients.
- **Correlation IDs:** Attach `correlationId` to every error response and Pino error log entry.
- **Hackathon exception:** Keep the hackathon evaluation endpoint's exact required output format unchanged.
- **UI error states:** Show safe retryable feedback and a copyable `correlationId` (`Geist Mono`) for unexpected errors.
