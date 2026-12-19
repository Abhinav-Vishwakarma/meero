# Security Register

Track identified vulnerabilities, mitigations, and verification status. **Never record live secrets or exploitable credentials here.**

| ID | Severity | Status | Category | Affected Resource | Summary / Risk | Mitigation Plan | Verification |
|---|---|---|---|---|---|---|---|
| `SEC-001` | Info | Mitigated (Design) | Documentation Exposure | `docs/` vs Fumadocs | Risk of exposing confidential threat model or internal governance in public docs website. | Separate Fumadocs content directory (`apps/web/content/`) from internal `docs/`; review build output. | Verify during `MEERO-008`. |
| `SEC-002` | Info | Open (Pending Impl) | API Docs Exposure | `/docs` (Swagger UI) | Internal/admin API routes must not be exposed publicly without appropriate protection. | Tag routes (`public` vs `internal`); gate or disable internal Swagger specs in production. | Verify during `MEERO-006`. |
| `SEC-003` | Info | Open (Pending Impl) | Demo Isolation | `/demo`, `organizations.is_demo` | Demo Superuser must never access non-demo orgs or platform admin endpoints. | Server-side hard guard in `packages/authorization` + negative integration tests. | Verify during `MEERO-003` & `MEERO-007`. |
| `SEC-004` | Info | Open (Pending Impl) | AI Prompt Injection | `agent-core`, `evidence-engine` | Untrusted PDFs/emails/messages attempting to override policy or force approvals. | Data/instruction separation, deterministic policy engine, tool allowlists, Zod validation, adversarial suite. | Verify during `MEERO-005`. |
