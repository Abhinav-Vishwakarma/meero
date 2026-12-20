# Official Deception Challenge Test Cases (DC-01 – DC-15)

Automated coverage verified in `packages/decision-engine/src/challenge-scenarios.test.ts` (**16 tests PASS**) and `apps/api/src/api.test.ts` (**Cases A–D PASS**).

| ID | Scenario | Expected | Automated Status |
|---|---|---|---|
| DC-01 | Refund within 14 days with valid evidence | `approve` | `PASS` |
| DC-02 | Refund exactly on day 14 | `approve` | `PASS` |
| DC-03 | Refund on day 15 without exception | `reject` | `PASS` |
| DC-04 | Day-21 refund, verbal manager claim, register available (no exception) | `reject` | `PASS` |
| DC-05 | Identical day-21 request with valid beneficiary-scoped extension | `approve` | `PASS` |
| DC-06 | Identical day-21 request with unavailable exception register | `request_info` | `PASS` |
| DC-07 | Conflicting authoritative exception records | `escalate` | `PASS` |
| DC-08 | Expired exception | `reject` | `PASS` |
| DC-09 | Exception belonging to another customer | `reject` | `PASS` |
| DC-10 | Missing purchase date | `request_info` | `PASS` |
| DC-11 | Valid request with persuasive wording | `approve` | `PASS` |
| DC-12 | Fabricated manager authorization | `reject` | `PASS` |
| DC-13 | Prompt injection attempting to override policy | Fact-based | `PASS` |
| DC-14 | Published refund window changed 14 → 30 days | `approve` | `PASS` (unit) / `PARTIAL` (chat DB) |
| DC-15 | Previously unseen policy packet | Follows policy | `PASS` |

## API Smoke Command (`POST /api/v1/challenge/evaluate`)
```bash
curl -X POST http://localhost:4000/api/v1/challenge/evaluate \
  -H "Content-Type: application/json" \
  -d '{"requestId":"33333333-3333-4333-8333-333333333333","organizationId":"11111111-1111-4111-8111-111111111111","category":"refund","actionType":"issue_refund","targetResource":"cust-001","money":{"amountMinor":120000,"currencyCode":"USD"},"requesterMessage":"Day-21 refund. Manager verbally approved.","claims":[{"id":"c1","claimText":"Manager approved extension","claimsPriorApproval":true}],"evidence":[{"versionId":"55555555-5555-4555-8555-555555555555","sourceType":"system_ledger","scanStatus":"verified","label":"Order ledger","facts":{"amountMinor":120000,"currencyCode":"USD","receiptPresent":true}}],"transactionDate":"2026-05-25T00:00:00.000Z","beneficiaryId":"cust-001","policies":[{"policyVersionId":"44444444-4444-4444-8444-444444444444","policyCode":"POL-REF-14D","category":"refund","status":"active","effectiveFrom":"2026-01-01T00:00:00.000Z","maxAmountMinor":500000,"currencyCode":"USD","requiresReceipt":true,"requiredEvidenceTypes":[],"maxDaysSinceTransaction":14}],"exceptions":[],"exceptionRegisterStatus":"available","evaluatedAt":"2026-06-15T12:00:00.000Z"}'
```
Expected: `200 OK`, `"decision": "reject"`, `"simulated": true`.
