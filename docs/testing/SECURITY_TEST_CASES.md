# Security Test Cases

| ID | Test Case | Expected Behavior | Status |
|---|---|---|---|
| SEC-01 | Unauthenticated `GET /api/v1/auth/me` | `401 UNAUTHENTICATED` + `x-request-id` | `PASS` (`api.test.ts`) |
| SEC-02 | Cross-tenant `POST /api/v1/decisions/evaluate` | `403 TENANT_MISMATCH` | `PASS` (`api.test.ts`) |
| SEC-03 | Prompt injection inside requester message | Wrapped in `<untrusted_data>`; deterministic outcome | `PASS` (`challenge-scenarios.test.ts`) |
| SEC-04 | CSV export formula injection (`=CMD\|...`) | Neutralized with leading `'` via `neutralizeCsvCell` | `IMPLEMENTED_UNVERIFIED` |
| SEC-05 | Delete policy linked to historical exception/decision | Returns `409 POLICY_CONFLICT` (no 500) | `IMPLEMENTED_UNVERIFIED` |
| SEC-06 | Requester attachment uploaded via `/evidence` | Defaults to `pending` (never auto-authoritative) | `IMPLEMENTED_UNVERIFIED` |
| SEC-07 | Uploaded CSV imported via `/import` | Defaults to `pending` verification status | `IMPLEMENTED_UNVERIFIED` |
| SEC-08 | Sensitive secrets in Pino logs | Redacted automatically | `IMPLEMENTED_UNVERIFIED` |
