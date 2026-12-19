import { authorize } from '@meero/authorization';
import type { Permission } from '@meero/contracts';
import type { FastifyRequest } from 'fastify';
import type { AppDependencies, ResolvedActorContext } from '../types.js';
import { ApiHttpError } from './correlation-and-errors.js';

declare module 'fastify' {
  interface FastifyRequest {
    actor?: ResolvedActorContext;
  }
}

export async function authenticateRequest(
  req: FastifyRequest,
  deps: AppDependencies,
): Promise<ResolvedActorContext> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiHttpError(401, 'UNAUTHENTICATED', 'Missing bearer authentication token.');
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const identity = await deps.verifyToken(token);
  const actor = await deps.resolveActor(identity);
  if (!actor) {
    throw new ApiHttpError(403, 'FORBIDDEN', 'No active organization membership found.');
  }
  req.actor = actor;
  return actor;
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
