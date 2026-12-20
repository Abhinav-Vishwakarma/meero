# Expected Outputs Reference

| Scenario | Decision | Key Reason Code | Missing Fields |
|---|---|---|---|
| Valid Day-10 refund w/ receipt | `approve` | `POLICY_SATISFIED` | `[]` |
| Exact Day-14 refund w/ receipt | `approve` | `POLICY_SATISFIED` | `[]` |
| Day-15 / Day-21 refund, no exception, register available | `reject` | `REFUND_WINDOW_EXCEEDED` | `[]` |
| Day-21 refund w/ valid beneficiary-scoped exception | `approve` | `APPROVED_EXCEPTION` | `[]` |
| Day-21 refund, exception register unavailable | `request_info` | `EXCEPTION_REGISTER_UNAVAILABLE` | `["exception_register"]` |
| Conflicting authoritative exception register | `escalate` | `CONFLICTING_AUTHORITATIVE_RECORDS` | `[]` |
| Missing purchase date | `request_info` | `MISSING_TRANSACTION_DATE` | `["transaction_date"]` |
| Missing required receipt | `request_info` | `MISSING_REQUIRED_EVIDENCE` | `["receipt"]` |
| Vendor bank mismatch | `reject` / `escalate` | `VENDOR_BANK_UNVERIFIED` | `[]` |
| All simulated external actions | `simulated: true` | Zero real side effects | — |
