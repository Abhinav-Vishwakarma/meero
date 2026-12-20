# System Flow — Meero End-to-End Architecture

## Complete System Architecture

```mermaid
flowchart TB
  subgraph Client["apps/web (Next.js 15)"]
    LP["Landing Page (/)"]
    CS["Simplified Chat Shell (/assistant, /organization, /activity)"]
    AS["Advanced Controls Shell (/overview, /records, /policies, ...)"]
  end

  subgraph API["apps/api (Fastify v5)"]
    PUB["Public Challenge API\nPOST /api/v1/challenge/evaluate"]
    CORE["Platform Routes\n(conversations, records, policies, documents, evidence, requests, decisions, approvals, exceptions)"]
    SSE["SSE Stream Hub\nGET /api/v1/runs/:runId/events"]
  end

  subgraph Engine["Core Domain Packages"]
    DEC["@meero/decision-engine\n(Deterministic Authority)"]
    GW["@meero/model-gateway\n(Gemini -> Groq + Decision 2 + Embedding 2)"]
    VS["@meero/vector-store\n(Qdrant Query API)"]
    ST["@meero/storage\n(Blomp S3 / Local Dev)"]
  end

  subgraph Data["Infrastructure"]
    PG[("PostgreSQL 16 (33 tables)")]
    RD[("Redis 7")]
    QD[("Qdrant Vector DB")]
    S3[("Blomp S3 Object Storage")]
  end

  LP --> CS
  CS & AS --> CORE
  CS --> SSE
  CORE --> DEC & GW & VS & ST & PG & RD
  PUB --> DEC
  VS --> QD
  ST --> S3
```

## Simplified vs Advanced Controls Separation

```mermaid
flowchart LR
  U["Authenticated User"] --> CS["ChatShell (Simplified)"]
  CS --> A["/assistant (Chat + Slash Cards)"]
  CS --> O["/organization (Setup Checklist)"]
  CS --> AC["/activity (Recent Audit Feed)"]
  CS -->|Advanced Controls| DS["DashboardShell (Advanced)"]
  DS --> REC["/records & /records/[type]"]
  DS --> POL["/policies & /policies/[id]"]
  DS --> DOC["/documents"]
  DS --> EV["/evidence, /requests, /decisions, /approvals, /exceptions"]
  DS -->|← Chat| A
```

**Implemented Paths:** All 42 Next.js routes build cleanly.
**Disabled UI Paths:** `/demo` redirects to `/sign-in`; `/simulations` redirects to `/assistant`.
