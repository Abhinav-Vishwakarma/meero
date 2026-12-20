# Company Record Retrieval & Vectorization Audit

## Matrix (All 11 Supported Record Types)

All 11 types are stored in PostgreSQL table **`company_records`** (`packages/database/src/schema/records.ts`). **NONE of them are vectorized into Qdrant.**

| Record type | Neon storage | Vectorized | Exact search | Semantic search | Related lookup | Used in decisions | Verified status |
|---|---|---|---|---|---|---|---|
| `customers` | `company_records` | No | Yes (`?q=`) | No | UI parent selector | Indirect (targetResource) | `IMPLEMENTED_UNVERIFIED` |
| `employees` | `company_records` | No | Yes (`?q=`) | No | UI selector | Indirect (targetResource) | `IMPLEMENTED_UNVERIFIED` |
| `departments` | `company_records` (+ `departments`) | No | Yes (`?q=`) | No | No | Indirect | `IMPLEMENTED_UNVERIFIED` |
| `transactions` | `company_records` | No | Yes (`?q=`) | No | UI child of customer | Partial (UI prefill) | `PARTIAL` |
| `expenses` | `company_records` | No | Yes (`?q=`) | No | No | Partial | `PARTIAL` |
| `vendors` | `company_records` | No | Yes (`?q=`) | No | UI parent selector | Partial (UI mismatch flag) | `PARTIAL` |
| `invoices` | `company_records` | No | Yes (`?q=`) | No | UI child of vendor | Partial | `PARTIAL` |
| `approvals` | `company_records` (+ `approval_tasks`) | No | Yes (`?q=`) | No | No | Partial | `PARTIAL` |
| `exceptions` | `company_records` (+ `exceptions`) | No | Yes (`?q=`) | No | No | Direct via `exceptions` table | `IMPLEMENTED_UNVERIFIED` |
| `leave_balances` | `company_records` | No | Yes (`?q=`) | No | No | No | `IMPLEMENTED_UNVERIFIED` |
| `access_records` | `company_records` | No | Yes (`?q=`) | No | No | No | `IMPLEMENTED_UNVERIFIED` |

## Recommendation
**Do NOT vectorize structured records.** Exact IDs, monetary minor units, purchase dates, bank refs, and exception windows belong strictly in PostgreSQL. Reserve Qdrant exclusively for approved unstructured policies, handbooks, and documents.
