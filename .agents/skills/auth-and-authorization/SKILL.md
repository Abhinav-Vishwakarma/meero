---
name: auth-and-authorization
description: Implement Clerk identity verification, service accounts, scoped RBAC, SoD, and Demo Superuser isolation.
---

# Authentication & Authorization Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Enforce Meero's deny-by-default `resource:action:scope` access control and identity verification.
- **When to use:** Protecting routes, adding permissions, service accounts, delegations, approval limits, or Demo org guards.
- **When not to use:** Purely cosmetic UI toggles (though UI may consume effective permissions as UX hints).
- **Required context:** `docs/security/AUTHENTICATION.md`, `AUTHORIZATION.md`, `PERMISSION_MATRIX.md`, `TENANT_ISOLATION.md`, `docs/product/USER_ROLES.md`.
- **Preconditions:** Permission key registered in `packages/contracts` and `PERMISSION_MATRIX.md`.
- **Workflow:** (1) Verify Clerk JWT signature/exp/iss or hashed service-account key in `packages/identity`. (2) Resolve active membership & org scope from DB. (3) Evaluate `authorize(actor, permission, context)` including department/resource/own scope, approval limits, SoD (`requesterId !== approverId`), and expiring delegations. (4) Emit `privilege_audit_events` on role/delegation changes. (5) Add hard `is_demo === true` guard for `Demo Superuser`.
- **Security considerations:** Fail closed; never trust client `userId`/`orgId`; never store tokens in browser storage; never expose prod access to Demo role.
- **Validation requirements:** Positive AND negative unit/integration tests for every permission, cross-tenant denial, self-approval denial, expired delegation, and Demo escape attempt.
- **Expected deliverables:** Guard/evaluator code, audit hooks, negative test suite, updated `PERMISSION_MATRIX.md`.
- **Completion checklist:** Deny by default · Backend enforced · SoD verified · Audit logged · Demo isolated.
- **Common failure patterns:** Relying on frontend hiding · Allowing self-approval · Unrevoked delegations · Checking JWT without verifying signature/membership.
- **References:** `AUTHENTICATION.md`, `AUTHORIZATION.md`, `PERMISSION_MATRIX.md`.
