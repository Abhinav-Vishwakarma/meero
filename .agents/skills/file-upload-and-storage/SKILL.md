---
name: file-upload-and-storage
description: Implement secure file uploads and Blomp S3-compatible path-style object storage in Meero.
---

# File Upload & Storage Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Safely accept, validate, hash, store, and serve private tenant-scoped files via Blomp S3-compatible storage.
- **When to use:** Working on `packages/storage` or evidence upload/download API routes.
- **When not to use:** Evidence authority logic or claim extraction (use `evidence-processing`).
- **Required context:** `docs/security/FILE_SECURITY.md`, `docs/security/TENANT_ISOLATION.md`, `docs/engineering/DEPLOYMENT.md`.
- **Preconditions:** Blomp env vars validated at startup (`forcePathStyle: true`); compatibility smoke test plan reviewed (`ISS-002`).
- **Workflow:** (1) Stream bounded multipart upload (`<= 10 MB` default). (2) Validate MIME allowlist **and** magic bytes. (3) Sanitize `original_filename`; generate server-side key `org/{orgId}/{itemId}/{versionId}/{uuid}`. (4) Compute SHA-256 hash; store with `scan_status = pending`. (5) Upload privately to Blomp via adapter interface. (6) Serve downloads only after `evidence:read` + org check (short-lived signed URL if verified supported, else authorized proxy stream with `nosniff` + `attachment`).
- **Security considerations:** Reject path traversal (`..`, null bytes) and bomb-prone archives; clean up orphaned uploads on failure; never expose bucket publicly.
- **Validation requirements:** Tests for spoofed MIME/extension, oversize file, path traversal filename, cross-tenant download denial, and Blomp smoke test.
- **Expected deliverables:** S3 adapter, upload/download route integration, security tests.
- **Completion checklist:** Path-style enabled · Magic-byte check · SHA-256 stored · Tenant-scoped key · Private download verified.
- **Common failure patterns:** Trusting client `Content-Type` · Using raw filename in S3 key · Assuming presigned URLs work without testing Blomp.
- **References:** `FILE_SECURITY.md`, `TENANT_ISOLATION.md`, `ISSUE_REGISTER.md` (`ISS-002`).
