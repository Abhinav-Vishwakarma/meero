import type { Permission, PermissionScope, RoleKey } from '@meero/contracts';
import { ROLE_DEFAULT_PERMISSIONS } from './permission-map.js';

export interface ActiveDelegation {
  permissions: readonly Permission[];
  maxAmountMinor?: bigint;
  currencyCode?: string;
  startsAt: Date;
  expiresAt: Date;
  revokedAt?: Date | null;
}

export interface ActorContext {
  principalId: string;
  organizationId: string;
  role: RoleKey;
  scope: PermissionScope;
  departmentId?: string;
  approvalLimitMinor?: bigint;
  currencyCode?: string;
  allowedTools?: readonly string[];
  delegations?: readonly ActiveDelegation[];
}

export interface ResourceContext {
  organizationId: string;
  isDemoOrg: boolean;
  departmentId?: string;
  ownerId?: string;
  requesterId?: string;
  policyAuthorId?: string;
  amountMinor?: bigint;
  currencyCode?: string;
  toolName?: string;
  now?: Date;
}

export type AuthorizationResult =
  | { allowed: true }
  | {
      allowed: false;
      reasonCode:
        | 'TENANT_MISMATCH'
        | 'DEMO_ISOLATION_DENIED'
        | 'FORBIDDEN'
        | 'SELF_APPROVAL_DENIED'
        | 'APPROVAL_LIMIT_EXCEEDED'
        | 'TOOL_NOT_ALLOWED';
    };

/**
 * Pure, deny-by-default authorization evaluator.
 * Zero DB, HTTP, Redis, or LLM dependencies.
 */
export function authorize(
  actor: ActorContext,
  permission: Permission,
  resource: ResourceContext,
): AuthorizationResult {
  const now = resource.now ?? new Date();

  // 1. Strict tenant boundary
  if (actor.organizationId !== resource.organizationId) {
    return { allowed: false, reasonCode: 'TENANT_MISMATCH' };
  }

  // 2. Hard Demo Superuser isolation (fictional demo org only)
  if (actor.role === 'demo_superuser' && !resource.isDemoOrg) {
    return { allowed: false, reasonCode: 'DEMO_ISOLATION_DENIED' };
  }

  // 3. Service-account explicit tool allowlist
  if (actor.role === 'service_account' && resource.toolName) {
    const allowed = actor.allowedTools ?? [];
    if (!allowed.includes(resource.toolName)) {
      return { allowed: false, reasonCode: 'TOOL_NOT_ALLOWED' };
    }
  }

  // 4. Role permission OR active non-revoked delegation
  const hasRolePerm = ROLE_DEFAULT_PERMISSIONS[actor.role].includes(permission);
  const matchingDelegation = (actor.delegations ?? []).find(
    (d) =>
      !d.revokedAt &&
      d.startsAt <= now &&
      now < d.expiresAt &&
      d.permissions.includes(permission),
  );

  if (!hasRolePerm && !matchingDelegation) {
    return { allowed: false, reasonCode: 'FORBIDDEN' };
  }

  // 5. Scope enforcement (department / own)
  if (actor.scope === 'department') {
    if (!actor.departmentId || !resource.departmentId || actor.departmentId !== resource.departmentId) {
      return { allowed: false, reasonCode: 'FORBIDDEN' };
    }
  } else if (actor.scope === 'own') {
    if (!resource.ownerId || resource.ownerId !== actor.principalId) {
      return { allowed: false, reasonCode: 'FORBIDDEN' };
    }
  }

  // 6. Separation of duties: no self-approval or self-override
  if (
    (permission === 'request:review' ||
      permission === 'exception:approve' ||
      permission === 'decision:override') &&
    resource.requesterId &&
    resource.requesterId === actor.principalId
  ) {
    return { allowed: false, reasonCode: 'SELF_APPROVAL_DENIED' };
  }

  if (
    permission === 'policy:publish' &&
    resource.policyAuthorId &&
    resource.policyAuthorId === actor.principalId &&
    actor.role === 'policy_manager'
  ) {
    return { allowed: false, reasonCode: 'SELF_APPROVAL_DENIED' };
  }

  // 7. Monetary approval limit check (exact integer minor units + currency match)
  if (resource.amountMinor !== undefined && resource.currencyCode) {
    const limit = matchingDelegation?.maxAmountMinor ?? actor.approvalLimitMinor;
    const limitCurrency = matchingDelegation?.currencyCode ?? actor.currencyCode;
    if (limit !== undefined) {
      if (limitCurrency !== resource.currencyCode || resource.amountMinor > limit) {
        return { allowed: false, reasonCode: 'APPROVAL_LIMIT_EXCEEDED' };
      }
    }
  }

  return { allowed: true };
}
