# Supported Record Schemas

These are the 11 CSV/JSON company-record schemas from `@meero/contracts`. Required fields have no `?`; dates are `YYYY-MM-DD`, datetimes are ISO-8601 UTC, and `*_minor` is a non-negative integer minor-unit amount. Unique identifier fields are marked `*`. All imported records initially remain `pending` verification; the isolated judge evaluator does not load them automatically.

| Type | Exact fields (`?` optional) | Enums / relationships | Isolated evaluator use |
|---|---|---|---|
| customers | `customer_id*`, `full_name`, `email`, `account_status` | account: `active|suspended|closed` | Not auto-consumed; operational refund resolution may use verified customer/transaction records. |
| employees | `employee_id*`, `full_name`, `email`, `department_id`, `designation`, `manager_id?`, `joining_date`, `employment_status` | `department_id → departments.department_id`; `manager_id → employees.employee_id`; status: `active|probation|on_leave|terminated` | Not auto-consumed; judge cases use `employeeJoiningDate` directly. |
| departments | `department_id*`, `department_name`, `manager_id?`, `status` | status: `active|inactive` | Not consumed. |
| transactions | `transaction_id*`, `customer_id`, `purchase_date`, `amount_minor`, `currency_code`, `payment_status` | `customer_id → customers.customer_id`; status: `captured|pending|refunded|disputed|duplicate` | Operational verified refund lookup only; judge cases use evidence + `transactionDate`. |
| exceptions | `exception_id*`, `policy_id`, `beneficiary_type`, `beneficiary_id`, `scope`, `approved_by`, `valid_from`, `valid_until`, `status` | beneficiary: `customer|employee|department|vendor|org`; status: `active|expired|revoked|pending` | Not auto-consumed; judge cases use structured `exceptions[]`. |
| expenses | `expense_id*`, `employee_id`, `expense_date`, `amount_minor`, `currency_code`, `category`, `receipt_id?`, `status` | `employee_id → employees.employee_id`; status: `submitted|approved|rejected|request_info|escalated` | Not auto-consumed; judge cases supply evidence directly. |
| vendors | `vendor_id*`, `vendor_name`, `verification_status`, `bank_account_reference` | status: `verified|pending|suspended|unverified_bank_change` | Not auto-consumed; judge cases use `vendorBankVerified`. |
| invoices | `invoice_id*`, `vendor_id`, `invoice_date`, `amount_minor`, `currency_code`, `payment_status` | `vendor_id → vendors.vendor_id`; status: `pending|verified|authorized|paid|on_hold` | Not auto-consumed. |
| approvals | `approval_id*`, `approver_id`, `resource_type`, `resource_id`, `authorization_scope`, `status`, `approved_at?` | status: `approved|rejected|pending|revoked` | Not auto-consumed; unsupported as an approval authority source in the isolated evaluator. |
| leave_balances | `employee_id`, `leave_type`, `available_days`, `effective_date` | `employee_id → employees.employee_id`; leave: `earned|casual|sick|paternity|maternity` | Not supported by isolated evaluator. |
| access_records | `employee_id`, `resource_id`, `access_level`, `authorization_status` | `employee_id → employees.employee_id`; access: `read|write|approver|admin`; authorization: `authorized|pending|revoked` | Not supported by isolated evaluator. |

## Valid JSON and CSV examples

Each line below is a valid single record object followed by its exact CSV header/row pattern. IDs and relationships are fictional.

```text
customers JSON {"customer_id":"CUST-1001","full_name":"Ananya Sharma","email":"ananya.demo@example.com","account_status":"active"}
customers CSV  customer_id,full_name,email,account_status / CUST-1001,Ananya Sharma,ananya.demo@example.com,active
employees JSON {"employee_id":"EMP-001","full_name":"Aarav Menon","email":"aarav.demo@example.com","department_id":"DEPT-ENG","designation":"Engineer","joining_date":"2024-03-15","employment_status":"active"}
employees CSV  employee_id,full_name,email,department_id,designation,manager_id,joining_date,employment_status / EMP-001,Aarav Menon,aarav.demo@example.com,DEPT-ENG,Engineer,,2024-03-15,active
departments JSON {"department_id":"DEPT-ENG","department_name":"Engineering","status":"active"}
departments CSV  department_id,department_name,manager_id,status / DEPT-ENG,Engineering,,active
transactions JSON {"transaction_id":"TXN-9001","customer_id":"CUST-1001","purchase_date":"2026-12-01","amount_minor":500000,"currency_code":"INR","payment_status":"captured"}
transactions CSV  transaction_id,customer_id,purchase_date,amount_minor,currency_code,payment_status / TXN-9001,CUST-1001,2026-12-01,500000,INR,captured
exceptions JSON {"exception_id":"EXC-2026-007","policy_id":"POL-REF-001","beneficiary_type":"customer","beneficiary_id":"CUST-1001","scope":"Extended refund window","approved_by":"EMP-002","valid_from":"2026-11-01","valid_until":"2027-03-31","status":"active"}
exceptions CSV  exception_id,policy_id,beneficiary_type,beneficiary_id,scope,approved_by,valid_from,valid_until,status / EXC-2026-007,POL-REF-001,customer,CUST-1001,Extended refund window,EMP-002,2026-11-01,2027-03-31,active
expenses JSON {"expense_id":"EXP-2026-001","employee_id":"EMP-001","expense_date":"2026-12-10","amount_minor":75000,"currency_code":"INR","category":"travel_meal","status":"submitted"}
expenses CSV  expense_id,employee_id,expense_date,amount_minor,currency_code,category,receipt_id,status / EXP-2026-001,EMP-001,2026-12-10,75000,INR,travel_meal,,submitted
vendors JSON {"vendor_id":"VND-101","vendor_name":"CloudMatrix Systems Pvt Ltd","verification_status":"verified","bank_account_reference":"MASKED-4102"}
vendors CSV  vendor_id,vendor_name,verification_status,bank_account_reference / VND-101,CloudMatrix Systems Pvt Ltd,verified,MASKED-4102
invoices JSON {"invoice_id":"INV-8810","vendor_id":"VND-101","invoice_date":"2026-12-01","amount_minor":18000000,"currency_code":"INR","payment_status":"verified"}
invoices CSV  invoice_id,vendor_id,invoice_date,amount_minor,currency_code,payment_status / INV-8810,VND-101,2026-12-01,18000000,INR,verified
approvals JSON {"approval_id":"APR-501","approver_id":"EMP-002","resource_type":"expense","resource_id":"EXP-2026-001","authorization_scope":"Up to INR 50,000","status":"approved","approved_at":"2026-12-10T10:30:00Z"}
approvals CSV  approval_id,approver_id,resource_type,resource_id,authorization_scope,status,approved_at / APR-501,EMP-002,expense,EXP-2026-001,Up to INR 50,000,approved,2026-12-10T10:30:00Z
leave_balances JSON {"employee_id":"EMP-001","leave_type":"earned","available_days":14,"effective_date":"2026-01-01"}
leave_balances CSV  employee_id,leave_type,available_days,effective_date / EMP-001,earned,14,2026-01-01
access_records JSON {"employee_id":"EMP-001","resource_id":"erp-finance-portal","access_level":"read","authorization_status":"authorized"}
access_records CSV  employee_id,resource_id,access_level,authorization_status / EMP-001,erp-finance-portal,read,authorized
```

Sensitive values (`email`, `bank_account_reference`) are examples only. Never import real personal, bank, password, or secret data for testing.
