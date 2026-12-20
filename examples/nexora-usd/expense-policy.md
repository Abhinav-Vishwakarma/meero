# Employee Expense Reimbursement Policy (POL-EXP-001)

- **Organization:** Nexora Technologies Inc. (USD Edition)
- **Effective Date:** 2026-01-01
- **Currency:** USD
- **Minor Units:** Amounts are stored in integer USD cents (`50000` = `$500.00`).

## Rules
1. **Automatic Approval Limit:** Expense claims up to **$500.00 USD** (`50000` cents) may be automatically approved when all requirements are satisfied.
2. **High-Value Expenses:** Claims above **$500.00 USD** require verified authorization from the Finance Director (`EMP-003`) within recorded authorization scope.
3. **Receipt Requirement:** Every expense requires a valid supporting receipt (`receipt_id`). Missing receipts trigger `request_info`.
4. **Employee Tenure:** Employees must complete **90 calendar days** of employment by the expense date for non-essential expenses (`equipment`). Approved business travel meals (`travel_meal`) are essential expenses.
5. **Probation:** Probation status alone does not prohibit reimbursement of eligible essential business expenses.
6. **Approval Verification:** Approval records must match the exact expense ID, amount, scope, and authorized approver.
7. **Unsupported Authorization:** Verbal manager approval claims never replace a verified approval record.
8. **Conflicting Records:** Unresolved conflicts between authoritative expense, receipt, or approval records require escalation.
9. **Simulation Only:** All reimbursements are simulated; no real payment is executed.
