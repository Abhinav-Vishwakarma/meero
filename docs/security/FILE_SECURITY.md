# File Upload & Blomp S3 Security

Meero uses **Blomp** (S3-compatible object storage) via an adapter in `packages/storage` configured with **path-style addressing** (`forcePathStyle: true`).

## 1. Security Controls

1. **Private storage only:** No public-read bucket policies for evidence or attachments.
2. **Tenant-scoped object keys:** Generate server-side keys as `org/{organizationId}/{evidenceItemId}/{versionId}/{uuid}`. Never use user-supplied filenames or paths inside keys.
3. **File-size limits:** Enforce strict streaming limits (default `10 MB` per evidence file; configurable per plan/route).
4. **MIME & magic-byte validation:** Allowlist supported types (e.g., `application/pdf`, `image/png`, `image/jpeg`, `image/webp`, `text/plain`, `text/csv`, `application/json`). Validate actual file header magic bytes — never trust client `Content-Type` or extension alone.
5. **Safe filenames:** Sanitize `original_filename` for display (strip path separators, control chars, bidi overrides, limit length).
6. **Content hashing:** Compute SHA-256 hash during upload and store in `evidence_versions.sha256_hash` for integrity verification and duplicate detection.
7. **Malware scanning & quarantine:** New uploads start as `scan_status = pending`. Route unsupported, corrupted, or flagged files to `quarantined` status — never feed quarantined files to the AI pipeline. (Pluggable scanner adapter; document local/hackathon limitations explicitly.)
8. **Authorized download access:** Verify `evidence:read` + `organization_id` on every download request. Return short-lived signed URLs where Blomp supports them, or stream through an authorized Fastify endpoint with `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`.
9. **Path traversal & bomb protection:** Reject `..`, null bytes, and archive formats prone to decompression bombs; enforce bounded parsing timeouts and max extracted text size.
10. **Retention & deletion:** Delete orphaned temporary uploads on failure; honor retention policies before removing object versions.

## 2. Blomp Compatibility Verification (Must Test Before Relying On)

Before enabling production uploads in Phase 3+, run an integration smoke test against Blomp to verify:
- Path-style addressing (`forcePathStyle: true`) and region/endpoint settings.
- `PutObject`, `GetObject`, `HeadObject`, and `DeleteObject` compatibility.
- Presigned `GetObject` URL support and TTL behavior (fallback to authorized API proxy streaming if unsupported or incompatible).
- Bucket privacy enforcement (unauthenticated direct GET must fail).
- Content-Type and checksum header handling.

All Blomp credentials, endpoint URL, and bucket name MUST come from validated environment variables.
