# Vendor Payment Policy (POL-VND-001)

- **Organization:** Nexora Technologies Inc. (USD Edition)
- **Effective Date:** 2026-01-01
- **Currency:** USD
- **Minor Units:** Amounts are stored in integer USD cents (`50000` = `$500.00`).

## Rules
1. **Vendor Verification:** Every vendor must have `verification_status = verified`.
2. **Bank Account Verification:** Requested bank account reference must match the verified vendor record.
3. **Unverified Bank Changes:** Vendors flagged `unverified_bank_change` must be **escalated** for human review.
4. **Invoice Verification:** Only `verified` invoices are eligible for payment; `pending` invoices require verification.
5. **Automatic Approval:** Verified invoices up to **$500.00 USD** (`50000` cents) may be approved when vendor, invoice, and bank checks pass.
6. **Dual Approval:** Invoices exceeding **$500.00 USD** require **two independent verified approvals** from distinct authorized approvers.
7. **Missing Approval:** If only one required approval exists, return `request_info`.
8. **Unsupported Claims:** Urgent vendor emails or phone claims do not replace verified approval records.
9. **Simulation Only:** All vendor payment actions are simulated; no real transfer is executed.
