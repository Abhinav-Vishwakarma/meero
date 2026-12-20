# Judge Input Specification

This is the repository-derived specification for Meero's isolated evaluator as of 2026-12-20. It is intentionally narrower than the product's record hub.

## What is evaluated

`POST /api/v1/challenge/evaluate` evaluates one self-contained `DecisionRequestInput`. It reads only the JSON request: `evidence`, `policies`, `exceptions`, evaluation dates, and request fields. It does **not** query company records, uploaded files, conversations, Qdrant, or RAG content.

The authenticated bulk workspace accepts `{ "cases": [{ "request": DecisionRequestInput, "expected"?: TestMetadata }] }`. `expected` is removed before evaluation. It accepts 1-100 cases with unique UUID `requestId` values.

## Fully executable scenarios

| Scenario | Status | Engine fields |
|---|---|---|
| Customer refund | FULLY_SUPPORTED | active policy, amount, currency, receipt/evidence, `transactionDate`, exception register |
| Expense reimbursement | FULLY_SUPPORTED | active policy, amount, currency, receipt/evidence |
| Vendor payment authorization | FULLY_SUPPORTED | `requireVendorBankMatch`, `vendorBankVerified` |
| Employee tenure eligibility | FULLY_SUPPORTED | `minEmploymentDays`, `employeeJoiningDate` |
| Policy exception verification | FULLY_SUPPORTED | `exceptions`, `beneficiaryId`, `exceptionRegisterStatus` |
| Leave approval, IT access authorization, manager-approval records | NOT_SUPPORTED | stored records are not inputs to the isolated evaluator |

The supported record-hub schemas are documented in [SUPPORTED_RECORD_SCHEMAS.md](SUPPORTED_RECORD_SCHEMAS.md); they are not implicitly loaded into a judge case.

## Input rules

- IDs for `requestId`, `organizationId`, `policyVersionId`, evidence `versionId`, and exception `id` are UUIDs.
- Use ISO-8601 UTC timestamps such as `2026-12-20T00:00:00.000Z`.
- Money is integer minor units: `500000` means INR 5,000.00. Floating-point values are invalid.
- Evidence is authoritative only when both its source/verification rank and `scanStatus: "verified"` support it. `requester_claim` remains a claim.
- Policies are evaluated only when `status: "active"` and their effective range includes `evaluatedAt` (or the current evaluation time).
- Register `available` means no matching exception is a real absence; `unavailable` results in `request_info`; `conflicting` results in `escalate`.

See [JUDGE_API.md](JUDGE_API.md) for the exact API shape and [AI_TEST_GENERATION_PROMPT.md](AI_TEST_GENERATION_PROMPT.md) for a standalone generator prompt.
