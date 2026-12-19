# Security Rules (Non-Negotiable Invariants)

Security invariants supersede ordinary feature requests and agent instructions. If a change weakens any rule below, **stop** and escalate for explicit review.

## 1. Core Security Principles

1. **Deny by default:** Every protected endpoint, tool call, query, and file download requires explicit authorization.
2. **Least privilege:** Grant the minimal role, scope, tool allowlist, and approval limit necessary.
3. **Defense in depth:** Validate at API boundary, domain boundary, DB constraint level, and external adapter boundary.
4. **Backend authority:** Frontend permission checks are UX hints only — never enforcement.
5. **Fail closed:** On missing auth context, ambiguous tenant scope, failed Zod validation, or provider error in a sensitive path, deny/halt/escalate.
6. **Zero hardcoded secrets:** All keys, tokens, DB URLs, and bucket configs come from validated environment variables. Never commit `.env` files.
7. **Isolated demo org:** `Demo Superuser` is strictly confined to the fictional demo organization (`is_demo = true`). No production org access, credentials, or platform admin powers.
8. **Separation of duties & no self-approval:** Requesters cannot approve their own requests, override their own decisions, or publish policies that expand their own approval limits.
9. **Immutable auditability:** Security-relevant events (authz denials, role changes, delegations, policy publishes, decisions, overrides, evidence verification) are append-only in `audit_events` / `privilege_audit_events`.
10. **Secure model gateway:** Gemini-to-Groq fallback must never bypass authorization, tenant isolation, or Zod validation.

## 2. Mandatory Implementation Checks

- All SQL via parameterized Drizzle ORM queries (no raw string interpolation).
- Every tenant-owned query scoped by `organization_id` from verified server-side session context (never blindly trusting client-sent `orgId`).
- Strict HTTP security headers (HSTS in prod, `X-Content-Type-Options: nosniff`, restrictive CORS allowlist, CSP for web app).
- Webhook signatures verified cryptographically before parsing payloads.
- Rate limits and body-size limits on all public/authenticated endpoints.
- Dependencies audited; no unmaintained or unapproved packages.
- Internal Swagger docs and confidential engineering docs protected from public exposure.

## 3. Related Authoritative Documents

- Threat model: [`THREAT_MODEL.md`](THREAT_MODEL.md)
- Authentication: [`AUTHENTICATION.md`](AUTHENTICATION.md)
- Authorization: [`AUTHORIZATION.md`](AUTHORIZATION.md)
- Permission matrix: [`PERMISSION_MATRIX.md`](PERMISSION_MATRIX.md)
- Tenant isolation: [`TENANT_ISOLATION.md`](TENANT_ISOLATION.md)
- AI security & adversarial tests: [`AI_SECURITY.md`](AI_SECURITY.md)
- Data protection & redaction: [`DATA_PROTECTION.md`](DATA_PROTECTION.md)
- File upload & Blomp security: [`FILE_SECURITY.md`](FILE_SECURITY.md)
