# Data Flow & Persistence Architecture

## Chat & Decision Data Flow

```mermaid
sequenceDiagram
  actor User
  participant UI as ChatFirstAssistant
  participant API as Fastify API
  participant PG as PostgreSQL (33 tables)
  participant QD as Qdrant
  participant AI as Gemini / Groq Gateway
  participant ENG as Deterministic Engine

  User->>UI: Send message / Slash command
  UI->>UI: Optimistic append + clear composer
  UI->>API: POST /api/v1/conversations/:id/messages
  API->>PG: Persist user message
  API->>QD: Retrieve candidate doc chunks (org-scoped)
  QD-->>API: Candidate chunks
  API->>PG: Revalidate approval/version/permissions
  API->>PG: Load active policies, evidence, exceptions
  alt Informational Question
    API->>AI: Generate grounded response (Gemini -> Groq)
    AI-->>API: Markdown answer
  else Decision Request
    API->>ENG: Deterministic evaluation (0 generative calls)
    ENG-->>API: approve / reject / request_info / escalate
    API->>PG: Persist request, decision, audit event
  end
  API-->>UI: Response + deduplicated citations + events
  UI->>UI: Reconcile optimistic message & render Markdown
```

## Structured Company Records Flow (Neon PostgreSQL Only)

CSV Upload → `POST /api/v1/records/:type/import/preview` (RFC 4180 parse, type/enum/date/FK/duplicate/circular-manager validation) → `POST /api/v1/records/:type/import/commit` → Stored in `company_records` (default `verificationStatus: 'pending'`) + `csv_import_jobs` + audit event. **Records are NOT automatically vectorized into Qdrant.**

## Document & Knowledge Flow (Blomp + PostgreSQL + Qdrant)

Upload → Validate MIME/magic bytes/size → Store original in Blomp S3 (or local dev fallback) → Extract text (`pdf-parse` / `mammoth` / UTF-8) → Save `company_documents` + `document_versions` → Admin **Approve** → Chunk text → Embed via `gemini-embedding-2` (768-dim) → Upsert to Qdrant via `vector_sync_outbox` → Track status in `document_indexing_state`.
