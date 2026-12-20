# Storage Architecture

| Concern | Primary Store | Local Dev Support | Package |
|---|---|---|---|
| Transactional DB | Neon PostgreSQL | Docker `postgres:16-alpine` (33 tables) | `@meero/database` |
| Vector Knowledge | Qdrant Cloud | Docker `qdrant/qdrant:latest` (`6333`/`6334`) | `@meero/vector-store` |
| Cache / Quotas | Upstash Redis | Docker `redis:7-alpine` | `@meero/cache` |
| Private Files | Blomp S3 (path-style) | Non-prod `local-dev` disk adapter | `@meero/storage` |

## File Security & Deletion
- MIME type, file extension, magic bytes, and size limits enforced on upload.
- Original files and SHA-256 hashes preserved in `document_versions` / `evidence_versions`.
- FK-safe `DELETE` handlers null `currentVersionId`/`activeVersionId` and remove child version rows first (`onDelete: 'restrict'` protection).
