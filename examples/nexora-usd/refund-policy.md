# Customer Refund Policy (POL-REF-001)

- **Organization:** Nexora Technologies Inc. (USD Edition)
- **Effective Date:** 2026-01-01
- **Currency:** USD
- **Minor Units:** Amounts are stored in integer USD cents (`50000` = `$500.00`).

## Rules
1. **Refund Window:** Customers may request refunds within **14 calendar days** of the original purchase date (inclusive of day 14).
2. **Automatic Approval Limit:** Refunds up to **$500.00 USD** (`50000` cents) may be automatically approved when all requirements are satisfied. Requests above `$500.00 USD` require authorized human review.
3. **Transaction Verification:** A verified transaction ledger entry or verified supporting receipt is mandatory. The transaction must belong to the requesting customer.
4. **Payment Status:** Standard refunds require a `captured` payment. Transactions marked `duplicate` must be escalated for reconciliation before approval.
5. **Refund Amount:** Requested amount must not exceed the verified remaining refundable balance.
6. **Verified Exceptions:** A verified, active, non-expired, non-revoked exception signed by the Finance Director (`EMP-003`) may extend the refund window for the specified beneficiary and scope.
7. **Exception Register Available:** If the 14-day window has expired and the available exception register contains no applicable verified exception, reject the request.
8. **Exception Register Unavailable:** If the window has expired and the exception register cannot be accessed, return `request_info`.
9. **Unsupported Claims:** Verbal claims, customer emails, or attached letters do not independently establish authorization.
10. **Conflicting Evidence:** Unresolved contradictory authoritative records must escalate for human review.
11. **Simulation Only:** All refund actions are simulated; no real payment is executed.
