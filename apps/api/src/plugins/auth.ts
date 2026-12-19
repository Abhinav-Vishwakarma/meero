import { createHash } from 'node:crypto';
import { authorize } from '@meero/authorization';
import type { Permission, RoleKey } from '@meero/contracts';
import {
  and,
  apiKeys,
  eq,
  isNull,
  memberships,
  organizations,
  roleAssignments,
  users,
} from '@meero/database';
import type { FastifyRequest } from 'fastify';
import type { AppDependencies, ResolvedActorContext } from '../types.js';
import { ApiHttpError } from './correlation-and-errors.js';

declare module 'fastify' {
  interface FastifyRequest {
    actor?: ResolvedActorContext;
  }
}

const ALLOWED_DEMO_ROLES = new Set<RoleKey>([
  'demo_superuser',
  'org_owner',
  'org_admin',
  'dept_manager',
  'policy_manager',
  'reviewer',
  'employee',
  'auditor',
  'developer',
]);

async function resolveDemoActor(
  deps: AppDependencies,
  requestedRoleRaw?: string,
): Promise<ResolvedActorContext | null> {
  if (!deps.enableDemoWorkspace || !deps.db) return null;
  const slug = deps.demoOrgSlug ?? 'meero-demo';

  const [org] = await deps.db
    .select()
    .from(organizations)
    .where(and(eq(organizations.slug, slug), eq(organizations.isDemo, true)))
    .limit(1);
  if (!org) return null;

  const [demoUser] = await deps.db
    .select()
    .from(users)
    .where(eq(users.clerkUserId, 'demo_user_admin'))
    .limit(1);
  if (!demoUser) return null;

  const role: RoleKey =
    requestedRoleRaw && ALLOWED_DEMO_ROLES.has(requestedRoleRaw as RoleKey)
      ? (requestedRoleRaw as RoleKey)
      : 'demo_superuser';

  return {
    principalId: demoUser.id,
    organizationId: org.id,
    organizationName: org.name,
    isDemoOrg: true,
    role,
    scope: 'org',
    approvalLimitMinor: role === 'employee' || role === 'auditor' ? 0n : 500_000n,
    currencyCode: 'USD',
    displayName: demoUser.displayName,
    email: demoUser.email,
  };
}

async function resolveApiKeyActor(
  deps: AppDependencies,
  rawKey: string,
): Promise<ResolvedActorContext | null> {
  if (!deps.db || !rawKey.startsWith('mrk_')) return null;
  const keyHash = createHash('sha256').update(rawKey).digest('hex');

  const [keyRow] = await deps.db
    .select()
    .from(apiKeys)
    .where(and(eq(apiKeys.keyHash, keyHash), isNull(apiKeys.revokedAt)))
    .limit(1);
  if (!keyRow || keyRow.expiresAt.getTime() < Date.now()) return null;

  const [org] = await deps.db
    .select()
    .from(organizations)
    .where(eq(organizations.id, keyRow.organizationId))
    .limit(1);
  if (!org) return null;

  await deps.db
    .update(apiKeys)
    .set({ lastUsedAt: new Date() })
    .where(eq(apiKeys.id, keyRow.id));

  return {
    principalId: keyRow.id,
    organizationId: org.id,
    organizationName: org.name,
    isDemoOrg: org.isDemo,
    role: 'service_account',
    scope: 'org',
    displayName: keyRow.name,
  };
}

export async function authenticateRequest(
  req: FastifyRequest,
  deps: AppDependencies,
): Promise<ResolvedActorContext> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();

    if (token.startsWith('mrk_')) {
      const apiActor = await resolveApiKeyActor(deps, token);
      if (!apiActor) {
        throw new ApiHttpError(401, 'UNAUTHENTICATED', 'Invalid or expired API key.');
      }
      req.actor = apiActor;
      return apiActor;
    }

    const identity = await deps.verifyToken(token);
    const actor = await deps.resolveActor(identity);
    if (!actor) {
      throw new ApiHttpError(403, 'FORBIDDEN', 'No active organization membership found.');
    }
    req.actor = actor;
    return actor;
  }

  // Strictly isolated Demo Workspace mode — NEVER accesses non-demo organizations or platform_super_admin
  const demoHeader = req.headers['x-meero-demo-mode'];
  if (deps.enableDemoWorkspace && demoHeader === 'true') {
    const requestedRole =
      typeof req.headers['x-meero-demo-role'] === 'string'
        ? req.headers['x-meero-demo-role']
        : undefined;
    const demoActor = await resolveDemoActor(deps, requestedRole);
    if (demoActor) {
      req.actor = demoActor;
      return demoActor;
    }
  }

  throw new ApiHttpError(401, 'UNAUTHENTICATED', 'Missing bearer authentication token.');
}

export async function resolveDbClerkActor(
  db: NonNullable<AppDependencies['db']>,
  clerkUserId: string,
  preferredOrgId?: string,
): Promise<ResolvedActorContext | null> {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.clerkUserId, clerkUserId))
    .limit(1);
  if (!user) return null;

  const userMemberships = await db
    .select()
    .from(memberships)
    .where(and(eq(memberships.userId, user.id), eq(memberships.status, 'active')));

  const selected =
    (preferredOrgId ? userMemberships.find((m) => m.organizationId === preferredOrgId) : undefined) ??
    userMemberships[0];
  if (!selected) return null;

  const [org] = await db
    .select()
    .from(organizations)
    .where(eq(organizations.id, selected.organizationId))
    .limit(1);
  if (!org) return null;

  const [assignment] = await db
    .select()
    .from(roleAssignments)
    .where(
      and(
        eq(roleAssignments.organizationId, org.id),
        eq(roleAssignments.principalId, user.id),
        isNull(roleAssignments.revokedAt),
      ),
    )
    .limit(1);

  return {
    principalId: user.id,
    organizationId: org.id,
    organizationName: org.name,
    isDemoOrg: org.isDemo,
    role: (assignment?.roleKey as RoleKey) ?? 'employee',
    scope: (assignment?.scopeType as ResolvedActorContext['scope']) ?? 'own',
    ...(selected.departmentId ? { departmentId: selected.departmentId } : {}),
    ...(assignment?.approvalLimitMinor !== null && assignment?.approvalLimitMinor !== undefined
      ? { approvalLimitMinor: assignment.approvalLimitMinor }
      : {}),
    ...(assignment?.currencyCode ? { currencyCode: assignment.currencyCode } : {}),
    displayName: user.displayName,
    email: user.email,
  };
}

export function enforcePermission(
  actor: ResolvedActorContext,
  permission: Permission,
  resourceOrgId?: string,
  isDemoOrg?: boolean,
): void {
  const result = authorize(actor, permission, {
    organizationId: resourceOrgId ?? actor.organizationId,
    isDemoOrg: isDemoOrg ?? actor.isDemoOrg,
  });
  if (!result.allowed) {
    const code = result.reasonCode === 'TENANT_MISMATCH' ? 'TENANT_MISMATCH' : 'FORBIDDEN';
    throw new ApiHttpError(403, code, 'You are not authorized to perform this action.');
  }
}
