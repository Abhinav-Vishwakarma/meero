import { randomUUID } from 'node:crypto';
import { ROLE_DEFAULT_PERMISSIONS } from '@meero/authorization';
import { and, eq, memberships, organizations, roleAssignments, users } from '@meero/database';
import { z } from 'zod';
import type { MeeroFastifyApp } from '../app.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import { authenticateRequest, resolveDbClerkActor } from '../plugins/auth.js';
import type { AppDependencies } from '../types.js';

const BootstrapSchema = z
  .object({
    displayName: z.string().trim().min(1).max(160).optional(),
    email: z.string().email().max(180).optional(),
  })
  .strict();

function initialWorkspaceSlug(): string {
  return `workspace-${randomUUID().replaceAll('-', '').slice(0, 16)}`;
}

export function registerAuthRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.post('/api/v1/auth/bootstrap', { schema: { tags: ['auth'] } }, async (req, reply) => {
    const authorization = req.headers.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      throw new ApiHttpError(401, 'UNAUTHENTICATED', 'Missing bearer authentication token.');
    }
    if (!deps.db) throw new ApiHttpError(503, 'DATABASE_ERROR', 'Workspace setup is temporarily unavailable.');

    const identity = await deps.verifyToken(authorization.slice('Bearer '.length).trim());
    const body = BootstrapSchema.parse(req.body);
    const db = deps.db;

    let [user] = await db
      .select()
      .from(users)
      .where(eq(users.clerkUserId, identity.clerkUserId))
      .limit(1);

    if (!user) {
      const [createdUser] = await db
        .insert(users)
        .values({
          clerkUserId: identity.clerkUserId,
          displayName: body.displayName ?? 'Meero member',
          email: body.email ?? `${identity.clerkUserId}@clerk.local`,
          status: 'active',
        })
        .onConflictDoNothing()
        .returning();
      user = createdUser;
      if (!user) {
        [user] = await db
          .select()
          .from(users)
          .where(eq(users.clerkUserId, identity.clerkUserId))
          .limit(1);
      }
    }
    if (!user) throw new ApiHttpError(500, 'INTERNAL_ERROR', 'Unable to provision user profile.');

    const [membership] = await db
      .select({ id: memberships.id })
      .from(memberships)
      .where(and(eq(memberships.userId, user.id), eq(memberships.status, 'active')))
      .limit(1);

    if (!membership) {
      const [organization] = await db
        .insert(organizations)
        .values({
          name: `${body.displayName ?? 'My'} Workspace`,
          slug: initialWorkspaceSlug(),
          isDemo: false,
          status: 'active',
          settingsJson: { currencyCode: 'USD', timezone: 'UTC', onboardingCompleted: false, simulationOnly: true },
        })
        .returning();
      if (!organization) throw new ApiHttpError(500, 'INTERNAL_ERROR', 'Unable to provision workspace.');

      await db.insert(memberships).values({ organizationId: organization.id, userId: user.id, status: 'active' });
      await db.insert(roleAssignments).values({
        organizationId: organization.id,
        principalType: 'user',
        principalId: user.id,
        roleKey: 'org_owner',
        scopeType: 'org',
        approvalLimitMinor: 1_000_000n,
        currencyCode: 'USD',
      });
    }

    const actor = await resolveDbClerkActor(db, identity.clerkUserId, identity.clerkOrgId);
    if (!actor) throw new ApiHttpError(500, 'INTERNAL_ERROR', 'Unable to resolve workspace membership.');
    return reply.code(200).send({
      principalId: actor.principalId,
      organizationId: actor.organizationId,
      organizationName: actor.organizationName,
      role: actor.role,
    });
  });

  app.get(
    '/api/v1/auth/me',
    {
      schema: {
        tags: ['public', 'auth'],
        summary: 'Return current authenticated actor and effective permissions (UX hints only)',
      },
    },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      return {
        principalId: actor.principalId,
        organizationId: actor.organizationId,
        role: actor.role,
        scope: actor.scope,
        isDemoOrg: actor.isDemoOrg,
        permissions: ROLE_DEFAULT_PERMISSIONS[actor.role],
      };
    },
  );
}
