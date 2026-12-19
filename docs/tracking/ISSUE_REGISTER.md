# Issue Register (Bugs, Debt & Open Questions)

| ID | Type | Severity | Status | Summary | Impacted Area | Next Action |
|---|---|---|---|---|---|---|
| `ISS-001` | Open Question | High | Open | Exact hackathon organizer API endpoint path, HTTP method, request schema, and response schema must be confirmed before Phase 4 implementation. | `apps/api`, `docs/architecture/API_CONTRACTS.md`, `docs/product/HACKATHON_SCOPE.md` | Confirm organizer spec and update `API_CONTRACTS.md` prior to `MEERO-005`. |
| `ISS-002` | Verification Needed | Medium | Open | Blomp S3-compatible path-style addressing, `PutObject`/`GetObject`/`DeleteObject`, and presigned URL support need a live smoke test. | `packages/storage`, `docs/security/FILE_SECURITY.md` | Run smoke test in `MEERO-006`; fall back to authorized API streaming proxy if presigned URLs are unsupported. |
| `ISS-003` | Tech Debt (Planned) | Low | Planned | Monorepo scaffolding, automated ESLint boundary rules, circular-dependency checks, and CI workflows are deferred to Phase 1 (`MEERO-002`). | Repo root, `scripts/`, `.github/workflows/` | Implement in `MEERO-002`. |
