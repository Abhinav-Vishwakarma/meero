# Supported Policy Rules

## Isolated evaluator packet

Each `policies[]` entry is strict JSON with: `policyVersionId` (UUID), `policyCode`, `category`, `status` (`draft|active|retired`), `effectiveFrom`, optional `effectiveTo`, `maxAmountMinor`, `currencyCode`, `requiresReceipt`, `requiredEvidenceTypes`, and optional `maxDaysSinceTransaction`, `minEmploymentDays`, `requireVendorBankMatch`.

Only `active` policies in their effective window are enforceable. Draft and retired policies may be present but do not confer authority. The engine applies all applicable policies; it does not use a separate priority number. A stricter failed rule cannot be bypassed by persuasive requester text.

```json
{
  "policyVersionId": "40000000-0000-4000-8000-000000000001",
  "policyCode": "REF-14D", "category": "refund", "status": "active",
  "effectiveFrom": "2026-01-01T00:00:00.000Z",
  "maxAmountMinor": 500000, "currencyCode": "INR",
  "requiresReceipt": true, "requiredEvidenceTypes": ["system_ledger"],
  "maxDaysSinceTransaction": 14
}
```

## Enforced capabilities

| Rule | Field | Behaviour |
|---|---|---|
| Amount/currency | `maxAmountMinor`, `currencyCode` | Applies safe integer minor-unit comparison; currency mismatch fails the rule. |
| Receipt/evidence | `requiresReceipt`, `requiredEvidenceTypes` | Missing authoritative verified evidence requests information; a requester claim does not satisfy it. |
| Refund window | `maxDaysSinceTransaction`, `transactionDate` | Exact UTC calendar-day comparison. Missing date requests information. |
| Employment tenure | `minEmploymentDays`, `employeeJoiningDate` | Exact UTC calendar-day comparison. Missing joining date requests information. |
| Vendor bank check | `requireVendorBankMatch`, `vendorBankVerified` | Missing verification requests information; `false` rejects. |
| Exceptions | `exceptions[]`, `beneficiaryId`, `exceptionRegisterStatus` | Valid unrevoked in-window exception can override the matching policy amount/window. |

## Evidence and conflicts

Evidence fields are exactly `versionId`, `sourceType`, `scanStatus`, `label`, and `facts`. Source types are `system_ledger`, `signed_document`, `verified_upload`, `email`, `api`, and `requester_claim`; scan states are `pending`, `verified`, `quarantined`, `rejected`. `facts` permits only `amountMinor`, `currencyCode`, `approvedByRole`, `receiptPresent`, `referenceId`, `status`.

Equal-authority contradictory verified facts escalate. Missing evidence returns `request_info` rather than a fabricated approval. The evaluator never executes payments or other external actions.

## Stored/RAG policies versus executable packets

The product can store Markdown policy documents and search approved content through RAG. Neither makes a rule executable by the isolated evaluator. Judges must provide the structured `policies[]` packet above.
