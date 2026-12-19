---
name: security-auditing
description: Conduct focused security, tenant-isolation, authorization, AI-safety, and dependency audits on Meero code.
---

# Security Auditing Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Identify and verify mitigation of vulnerabilities across API, DB, storage, frontend, and AI boundaries.
- **When to use:** After security-sensitive features, before phase completion/deployment, or when reviewing PRs touching auth/data/files/AI.
- **When not to use:** Trivial copy or formatting updates.
- **Required context:** `docs/security/SECURITY_RULES.md`, `THREAT_MODEL.md`, `AI_SECURITY.md`, `TENANT_ISOLATION.md`, `FILE_SECURITY.md`, `docs/tracking/SECURITY_REGISTER.md`.
- **Preconditions:** Target diff/module and trust boundaries identified.
- **Workflow:** (1) Check AuthN/AuthZ & deny-by-default on every entry point. (2) Verify `organization_id` scoping in DB, Redis, S3, retrieval, and TanStack Query. (3) Audit Zod validation, error envelopes, and secret hygiene. (4) Audit AI pipeline for prompt injection, untrusted content separation, tool allowlists, and fallback safety. (5) Check XSS/raw HTML and file upload magic-byte checks. (6) Record findings with severity in `SECURITY_REGISTER.md`.
- **Security considerations:** Do not exploit production data or log live secrets while auditing.
- **Validation requirements:** Write/run reproducing negative tests for every High/Critical finding before closing.
- **Expected deliverables:** Concise audit report, updated `SECURITY_REGISTER.md`, prioritized remediation tasks.
- **Completion checklist:** All trust boundaries reviewed · Findings triaged by severity · Regression tests added for fixes.
- **Common failure patterns:** Auditing only happy paths · Trusting mocks for DB/authz · Ignoring Swagger/docs exposure · Missing AI indirect injection checks.
- **References:** `SECURITY_RULES.md`, `THREAT_MODEL.md`, `AI_SECURITY.md`, `SECURITY_REGISTER.md`.
