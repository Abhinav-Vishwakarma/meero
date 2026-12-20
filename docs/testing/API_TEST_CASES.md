# API Test Cases

Verified via `pnpm --filter @meero/api test` (**3 test files, 17/17 PASS**):

- `GET /health/live` & `GET /health/ready` → `200 OK` (`PASS`)
- `GET /docs/json` → OpenAPI 3.1 JSON when enabled, `404` when disabled (`PASS`)
- `GET /api/v1/auth/me` without JWT → `401 UNAUTHENTICATED` + correlation ID (`PASS`)
- `POST /api/v1/decisions/evaluate` → ordered SSE events (`run.started` → `evidence.verifying` → `rule.evaluating` → `decision.validating` → `decision.completed`), `simulated: true` (`PASS`)
- Cross-tenant `POST /api/v1/decisions/evaluate` → `403 TENANT_MISMATCH` (`PASS`)
- `POST /api/v1/runs/:runId/cancel` → `200 OK` (`PASS`)
- `POST /api/v1/challenge/evaluate` Cases A–D → `reject`, `approve`, `request_info`, `escalate` (`PASS`)
- `src/lib/intent-router.test.ts` (10/10 `PASS`) & `src/lib/chunker.test.ts` (2/2 `PASS`)
