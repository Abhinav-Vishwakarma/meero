# Master AI Test Data Generation Prompt

Copy and paste into any AI assistant to generate consistent fictional UTF-8 CSVs + Markdown policy files matching `packages/contracts/src/records.ts`:

```text
Generate fictional UTF-8 CSV files and 3 Markdown policies for "Nexora Technologies Pvt. Ltd." (Bengaluru, INR, evaluation date 2026-12-20). Use exact headers below, NO extra columns, integer minor units (*_minor, ₹1 = 100 paise), ISO dates (YYYY-MM-DD), and ISO-8601 datetimes.

1. departments.csv: department_id,department_name,manager_id,status (3 active rows: DEPT-ENG, DEPT-FIN, DEPT-OPS)
2. employees.csv: employee_id,full_name,email,department_id,designation,manager_id,joining_date,employment_status (EMP-001..EMP-004 incl. one probation employee joined 2026-11-15)
3. customers.csv: customer_id,full_name,email,account_status (CUST-1001..CUST-1003 active)
4. transactions.csv: transaction_id,customer_id,purchase_date,amount_minor,currency_code,payment_status (TXN-9001 10 days old, TXN-9002 21 days old, TXN-9003 21 days old, TXN-9004 duplicate)
5. vendors.csv: vendor_id,vendor_name,verification_status,bank_account_reference (VND-101 verified, VND-102 unverified_bank_change, VND-103 verified)
6. invoices.csv: invoice_id,vendor_id,invoice_date,amount_minor,currency_code,payment_status (INV-8810..INV-8812)
7. expenses.csv: expense_id,employee_id,expense_date,amount_minor,currency_code,category,receipt_id,status (EXP-2026-001..EXP-2026-003 incl. one missing receipt)
8. approvals.csv: approval_id,approver_id,resource_type,resource_id,authorization_scope,status,approved_at (APR-501, APR-502)
9. exceptions.csv: exception_id,policy_id,beneficiary_type,beneficiary_id,scope,approved_by,valid_from,valid_until,status (EXC-2026-007 active for CUST-1003, EXC-2026-008 expired for CUST-1002)

Policies:
- refund-policy.md (POL-REF-001: 14-day window, ₹50,000 auto-approve, receipt required, valid exception overrides window)
- expense-policy.md (POL-EXP-001: ₹50,000 auto-approve, receipt required, 90-day tenure)
- vendor-payment-policy.md (POL-VND-001: verified bank match required, dual approval above ₹50,000)
```
