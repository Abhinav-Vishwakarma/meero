# Judge API

## Public isolated endpoint

- **Method/path:** `POST /api/v1/challenge/evaluate`
- **Base URL:** the deployed API origin supplied by the organizer (local development: `http://localhost:3001`)
- **Authentication:** none; this endpoint is intentionally isolated from Clerk and organization membership.
- **Headers:** `Content-Type: application/json`; `X-Request-Id` is optional.
- **Maximum JSON body:** 1 MB.

Input is the strict `DecisionRequestInput` object. Required top-level fields are `requestId`, `organizationId`, `category`, `actionType`, `targetResource`, `money`, and `requesterMessage`. Optional arrays default to empty: `claims` (max 50), `evidence` (max 100), `policies` (max 50), and `exceptions` (max 50). Optional contextual fields are `evaluatedAt`, `transactionDate`, `employeeJoiningDate`, `vendorBankVerified`, `beneficiaryId`, and `exceptionRegisterStatus` (`available|unavailable|conflicting`).

The endpoint's successful response contains **only**:

```json
{"case_id":"UUID","decision":"approve","reason_code":"POLICY_SATISFIED","evidence_ids":["UUID"],"missing_fields":[],"explanation":"Concise reviewer explanation.","simulated":true}
```

Allowed decisions are `approve`, `reject`, `request_info`, and `escalate`. The provisional endpoint applies its normal public route limiter; judges should submit individual cases responsibly. `400` is a schema error, `429` rate limited, and `500` unexpected server error. There is no deployed SLA value committed in the repository.

## Authenticated bulk companion

`POST /api/v1/judge/bulk/validate`, `POST /api/v1/judge/bulk/evaluate`, and `GET /api/v1/judge/bulk/:jobId` require a Clerk session with `agent:manage` (owner, admin, developer, or equivalent). The companion stores job status in the configured Redis-compatible cache, permits one active job, and starts cases at least three seconds apart (20/minute maximum). It does not modify the public endpoint or its response shape.
