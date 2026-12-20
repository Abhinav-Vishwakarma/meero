# Vector Index (Qdrant) & RAG Audit

- **Client:** `@qdrant/js-client-rest` Query API (`client.query()`) inside `@meero/vector-store`.
- **Embedding Model:** `gemini-embedding-2` (768-dim MRL, cosine distance).
- **Mandatory Filter:** `organizationId` applied on every query (never trusted from client).
- **PostgreSQL Revalidation:** Every returned Qdrant hit is revalidated in PostgreSQL for `approvalStatus === 'approved'`, active version, and permissions before entering prompt context.
- **Sync Mechanism:** Transactional outbox table `vector_sync_outbox` + status table `document_indexing_state`.
- **Cleanup on Delete:** `DELETE /api/v1/documents/:id` and `DELETE /api/v1/policies/:id` invoke `deactivateKnowledgeSource(...)` before deleting DB rows.
- **Runtime Note:** Live Qdrant container startup (`docker compose up -d qdrant`) and `node scripts/verify-qdrant-rag-live.mjs` are marked pending manual execution; live counts are **not fabricated**.
