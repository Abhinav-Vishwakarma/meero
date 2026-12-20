# Vector Search & Qdrant Architecture

## Package: `@meero/vector-store`

Uses the official `@qdrant/js-client-rest` modern Query API (`client.query()`).

| Setting | Source / Default |
|---|---|
| Env Toggle | `ENABLE_QDRANT` |
| URL / Auth | `QDRANT_URL` / `QDRANT_API_KEY` |
| Collection | `QDRANT_COLLECTION` (env-driven) |
| Embedding Model | `gemini-embedding-2` |
| Dimensions | `768` (MRL, auto-renormalized) |
| Distance Metric | Cosine |
| Mandatory Filter | `organizationId` (never trusted from client) |

## Indexed Payload Fields
`organizationId`, `documentId`, `documentVersionId`, `chunkId`, `documentTitle`, `documentCategory`, `sectionTitle`, `pageNumber`, `approvalStatus`, `visibilityScope`, `contentHash`, `embeddingModelVersion`, `indexedAt`.

## PostgreSQL Revalidation Invariant
Every Qdrant search result is revalidated against PostgreSQL for active version, `approvalStatus === 'approved'`, and tenant/department permissions **before** entering LLM context. Archived or deleted sources trigger `deactivateKnowledgeSource(...)` cleanly.
