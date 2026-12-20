# RAG & Qdrant Test Cases

Run after starting Qdrant (`docker compose up -d qdrant`):

```powershell
node scripts/verify-qdrant-rag-live.mjs
```

| ID | Query | Expected Retrieval | Expected Status |
|---|---|---|---|
| RAG-01 | What is our refund policy? | Qdrant chunks (`POL-REF-001`) + PG revalidation | `NOT_RUN` (live Qdrant) |
| RAG-02 | What is our reimbursement limit? | Approved expense policy chunks | `NOT_RUN` |
| RAG-03 | Who can approve my expenses? | Approval hierarchy chunks | `NOT_RUN` |
| RAG-04 | Archive a document → ask again | Excluded from Qdrant results | `NOT_RUN` |
| RAG-05 | Cross-tenant Qdrant query | Mandatory `organizationId` filter returns 0 foreign chunks | `NOT_RUN` |
