# Attachment Analysis Manual Test

## Current audit status

`NOT_RUN` for live attachment handling. Current implementation supports private storage and limited document parsing, but not OCR/multimodal receipt analysis.

| Step | User action | Input | Expected UI/backend output | Expected persisted data | Actual result | Status |
|---|---|---|---|---|---|---|
| 1 | Upload evidence | `POST /api/v1/evidence` multipart TXT/PDF/image | Upload result | Evidence/version, SHA-256, private object key | Not run | NOT_TESTED |
| 2 | Verify evidence | `POST /evidence/:id/verify` | Verified status | Updated evidence authority/status | Not run | NOT_TESTED |
| 3 | Ask receipt total | Receipt with unique total | Grounded extracted value | Extracted structured facts | Not supported by code | BLOCKED |
| 4 | Submit evidence in `/refund` | Verified receipt evidence ID | Evidence-aware deterministic result | Request/decision links | Not run | NOT_TESTED |

Never treat a requester attachment as verified evidence solely because it was uploaded or AI-extracted.
