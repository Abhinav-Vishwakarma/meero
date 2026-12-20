# Test Data Requirements (Exact Schemas)

Source of truth: `packages/contracts/src/records.ts`. All monetary values (`amount_minor`) are **integer minor units** (`₹5,000.00 = 500000`). Dates: `YYYY-MM-DD`. Datetimes: `YYYY-MM-DDTHH:mm:ssZ`.

| Order | Record Type | Exact Headers |
|---:|---|---|
| 1 | `departments` | `department_id,department_name,manager_id,status` |
| 2 | `employees` | `employee_id,full_name,email,department_id,designation,manager_id,joining_date,employment_status` |
| 3 | `customers` | `customer_id,full_name,email,account_status` |
| 4 | `transactions` | `transaction_id,customer_id,purchase_date,amount_minor,currency_code,payment_status` |
| 5 | `vendors` | `vendor_id,vendor_name,verification_status,bank_account_reference` |
| 6 | `invoices` | `invoice_id,vendor_id,invoice_date,amount_minor,currency_code,payment_status` |
| 7 | `expenses` | `expense_id,employee_id,expense_date,amount_minor,currency_code,category,receipt_id,status` |
| 8 | `approvals` | `approval_id,approver_id,resource_type,resource_id,authorization_scope,status,approved_at` |
| 9 | `exceptions` | `exception_id,policy_id,beneficiary_type,beneficiary_id,scope,approved_by,valid_from,valid_until,status` |
| 10 | `leave_balances` | `employee_id,leave_type,available_days,effective_date` |
| 11 | `access_records` | `employee_id,resource_id,access_level,authorization_status` |
