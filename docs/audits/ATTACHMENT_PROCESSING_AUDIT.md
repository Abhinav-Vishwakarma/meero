# Attachment Processing and Evidence Persistence Audit

- **Date:** 2026-12-20
- **Method:** Source inspection; live attachment tests are `NOT_TESTED` because the demo authentication path rejected the runtime verification script.

| Capability | Status | Evidence |
|---|---|---|
| Upload and private object storage | `PARTIAL` | Evidence/documents use tenant-scoped keys and storage adapters in `routes/evidence.ts` and `routes/documents.ts`. Live Blomp validation not executed. |
| TXT/Markdown/CSV/PDF/DOCX text extraction | `PARTIAL` | `lib/document-parser.ts` extracts these formats; PDF and DOCX parser output not runtime-tested. |
| PNG/JPEG/scanned PDF/receipt AI analysis | `MISSING` | Binary files return a manual-review placeholder; no OCR or multimodal request is built. |
| Structured receipt/invoice facts | `MISSING` | Evidence uploads persist filename/optional caller amount and `receiptPresent`; no file-content extraction. |
| Attachment contents sent to AI | `MISSING` | Conversation semantic signal uses `body.content`; evidence content is not included in the AI request. |
| Attachment use in decisions | `PARTIAL` | Attached evidence IDs are loaded; fallback facts make `receiptPresent: true`, but evidence remains pending unless separately verified. |
| Unverified claims separated from verified evidence | `PARTIAL` | Evidence begins `pending` and needs `POST /evidence/:id/verify`; no authenticity/record comparison is implemented. |
| Shared Qdrant indexing of attachments | `VERIFIED` (inspection) | Only approved company documents and active policy versions are indexed; ordinary evidence is not indexed. |
| Analysis/result reuse and hash deduplication | `MISSING` | SHA-256 is stored, but no duplicate lookup, extraction cache, or reusable attachment analysis was found. |
| Attachment audit trail | `PARTIAL` | Upload and verification audit events exist; extraction/AI analysis/model usage events do not. |

## P0 finding

**AT-01 — attachments are silently not read by AI or parsed into evidence facts.** `apps/api/src/routes/evidence.ts` stores metadata only. `apps/api/src/routes/conversations.ts` constructs evidence facts from metadata/defaults, while `apps/api/src/lib/document-parser.ts` is used only for company documents. Receipt, image, scanned-PDF, invoice, and prompt-injection attachment tests cannot meet the requested behavior.

## Additional findings

| ID | Severity | Finding | Recommended fix |
|---|---|---|---|
| AT-02 | High | `scanStatus` starts `pending`; no malware/OCR pipeline exists, while later decision mapping uses metadata-derived facts. | Introduce explicit upload processing states, bounded extractors, and fail closed until verification. |
| AT-03 | High | The evidence upload route accepts no conversation/message/request linkage. | Add optional scoped attachment linkage and immutable processing/analysis records. |
| AT-04 | Medium | There is no content-hash duplicate handling or analysis reuse. | Use tenant-scoped hash deduplication and reuse validated extraction results. |

## Proposed repair sequence (approval required)

1. Add a bounded attachment-processing pipeline with safe text extraction, optional OCR/multimodal capability, Zod-validated extracted claims, and no automatic verification.
2. Persist attachment-to-conversation/request linkage, processing states, safe audit data, provider usage, and errors.
3. Compare extracted claims with authoritative records before constructing deterministic-engine evidence.
4. Add adversarial and format fixtures, including malformed and prompt-injection documents.
