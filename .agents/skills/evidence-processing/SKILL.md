---
name: evidence-processing
description: Implement untrusted evidence ingestion, authority resolution, hashing, and claim verification.
---

# Evidence Processing Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Normalize, verify, hash, and rank multi-source evidence before it informs Meero decisions.
- **When to use:** Working on `packages/evidence-engine`, document extraction, claim verification, or authority ranking.
- **When not to use:** Raw S3 object transport/signed URLs (use `file-upload-and-storage`).
- **Required context:** `docs/architecture/AGENT_ARCHITECTURE.md`, `docs/security/AI_SECURITY.md`, `docs/security/FILE_SECURITY.md`.
- **Preconditions:** Evidence schema and authority hierarchy defined; file passed upload safety/quarantine checks.
- **Workflow:** (1) Treat all uploaded/external text as untrusted data. (2) Skip `quarantined` or failed-scan files. (3) Extract structured facts with bounded timeout/size and Zod validation. (4) Assign deterministic `authority_level` by verified source type. (5) Cross-check claims against evidence (`supported` / `contradicted` / `missing_evidence` / `unverified`). (6) Flag equal-authority contradictions for `risk-engine`.
- **Security considerations:** Never let document text modify permissions/policies; scope retrieval strictly by `organization_id`; redact PII in logs/traces.
- **Validation requirements:** Unit + adversarial tests for forged evidence, conflicting equal-authority records, missing records, prompt injection inside documents, and persuasive claims.
- **Expected deliverables:** Evidence processors, authority resolver, claim verifier, deterministic fixture tests.
- **Completion checklist:** Untrusted data boundary · Authority ranked deterministically · Version IDs pinned · Quarantined files blocked.
- **Common failure patterns:** Accepting requester statements as verified · Feeding prompt injections into policy rules · Missing SHA-256 provenance.
- **References:** `AI_SECURITY.md`, `FILE_SECURITY.md`, `AGENT_ARCHITECTURE.md`.
