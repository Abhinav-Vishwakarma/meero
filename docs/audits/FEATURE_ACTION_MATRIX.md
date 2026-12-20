# Feature-Action Matrix

| Page / Route | Action | Permission | Endpoint | Status |
|---|---|---|---|---|
| `/` | Hero composer → `/assistant?prompt=...` | Public | None | `WORKING` |
| `/assistant` | Optimistic send, Markdown, Copy/Download/Retry, Collapse refs | `request:create` | `POST /api/v1/conversations/:id/messages` | `WORKING` |
| `/assistant` | Slash commands (16) + persistent thread cards | Role-gated | Client + `/records` + `/requests` | `WORKING` |
| `/assistant` | Voice input (`en-IN`/`hi-IN`) | Browser mic | Web Speech API | `IMPLEMENTED_UNVERIFIED` |
| `/assistant` | Rename / Copy link / Delete conversation | `request:create` | `PATCH/DELETE /api/v1/conversations/:id` | `IMPLEMENTED_UNVERIFIED` |
| `/records/[type]` | Search, Create, Verify, Archive, Delete, Template, AI Prompt, Export, CSV Import | `policy:read`/`create`/`retire` | `/api/v1/records/:type/**` | `IMPLEMENTED_UNVERIFIED` |
| `/documents` | Upload, Approve, Approve All, Archive, Retry, Reindex, Download, Delete | `policy:*` | `/api/v1/documents/**` | `IMPLEMENTED_UNVERIFIED` |
| `/policies`, `/policies/[id]` | Create, Save Version, Publish, Test, Delete (409 if referenced) | `policy:*` | `/api/v1/policies/**` | `PARTIAL` |
| `/evidence` | Upload, Manual Create, Verify, Reject, Download, Delete | `evidence:*` | `/api/v1/evidence/**` | `IMPLEMENTED_UNVERIFIED` |
| `/exceptions` | Create, Approve, Revoke, Delete | `exception:*` | `/api/v1/exceptions/**` | `IMPLEMENTED_UNVERIFIED` |
| `POST /api/v1/challenge/evaluate` | Isolated Case A–D evaluation | Public (rate-limited) | `POST /api/v1/challenge/evaluate` | `WORKING` |
