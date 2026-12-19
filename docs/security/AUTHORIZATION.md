# Authorization & Access Control

While Clerk provides identity, **all application authorization is owned and enforced by Meero** inside `packages/authorization`.

## 1. Resource-Action-Scope Model

Every permission follows `resource:action` evaluated against a concrete **scope**:

- **Scope levels:** `org` (whole organization), `department` (department subtree), `resource` (specific entity ID), `own` (created/owned by the actor).
- **Canonical permissions:**
  ```text
  policy:read        policy:create      policy:update      policy:publish     policy:retire
  request:create     request:read       request:review
  decision:override
  evidence:upload    evidence:read      evidence:verify
  exception:create   exception:approve
  audit:read
  organization:manage
  integration:manage
  agent:manage
  simulation:execute
  ```

## 2. Mandatory Enforcement Rules

1. **Deny by default:** No matching active role assignment or delegation → `403 Forbidden`.
2. **Backend-only enforcement:** Every Fastify route handler and runtime agent tool call invokes `authorize(actor, permission, resourceContext)` before acting.
3. **Approval limits:** Financial approvals verify `amountMinor <= roleAssignment.approvalLimitMinor` in the exact matching currency. Exceeding limits automatically triggers `escalate`.
4. **Separation of duties (SoD):**
   - `requesterId !== approverId` (no self-approval).
   - `policyAuthorId !== policyPublisherId` where configured for sensitive financial/security policies.
   - Decision overrides require `decision:override` + documented justification + append-only audit event.
5. **Expiring delegations:** Delegations require explicit `starts_at`, `expires_at`, permission subset, optional amount cap, and immediate revocation support.
6. **Auditable privilege changes:** Every role grant, revocation, delegation, or service-account change writes to `privilege_audit_events`.
7. **Demo Superuser isolation:** `Demo Superuser` passes permission checks **only** when `resourceContext.organization.is_demo === true`. Any attempt to target a non-demo org or platform admin endpoint fails closed with `403`.
8. **AI Agent authorization:** Service accounts cannot invoke any tool outside their `allowed_tools` allowlist and cannot bypass policy limits or SoD.

## 3. Role Hierarchy Summary

See [`../product/USER_ROLES.md`](../product/USER_ROLES.md) for role descriptions and [`PERMISSION_MATRIX.md`](PERMISSION_MATRIX.md) for the complete page/API/action matrix.
