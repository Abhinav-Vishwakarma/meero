# Company Record Retrieval Architecture

## Current Retrieval Strategy

- **Structured Records (`company_records` table):** Stored in PostgreSQL (`packages/database/src/schema/records.ts`). Queried via exact `externalId` or JSON substring match in `GET /api/v1/records/:type?q=...`.
- **Unstructured Knowledge (`knowledge_chunks` + Qdrant):** Only approved `company_documents` and published `policies` are chunked, embedded with `gemini-embedding-2`, and indexed in Qdrant (`@meero/vector-store`).
- **Context-Aware UI Selection:** `RecordSelector` (`apps/web/src/components/chat/record-selector.tsx`) calls `GET /api/v1/records/:type` directly (0 AI calls) and filters child selectors client-side (e.g., `transactions` filtered by selected `customer_id`; `invoices` filtered by selected `vendor_id`).

## Important Architectural Finding

Structured company records (employees, customers, transactions, expenses, vendors, invoices, approvals, exceptions, leave balances, access records) are **NOT vectorized into Qdrant** — which is intentional and optimal for exact ID lookups, monetary math, date windows, and relational filtering.
