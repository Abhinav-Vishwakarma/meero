import { createHash, randomBytes } from 'node:crypto';
import {
  DepartmentCreateSchema,
  InvitationCreateSchema,
  MemberRoleUpdateSchema,
  OrgCreateSchema,
  OrgUpdateSchema,
} from '@meero/contracts';
import {
  and,
  departments,
  desc,
  eq,
  invitations,
  isNull,
  memberships,
  organizations,
  policies,
  policyVersions,
  roleAssignments,
  users,
} from '@meero/database';
import type { MeeroFastifyApp } from '../app.js';
import { createNotification, isUuid, recordAuditEvent, requireDatabase, slugify } from '../lib/audit.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

export function registerOrganizationRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  // List organizations available to caller
  app.get('/api/v1/orgs', { schema: { tags: ['organizations'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    const db = requireDatabase(deps.db);
    const rows = await db
      .select()
      .from(organizations)
      .where(eq(organizations.id, actor.organizationId));
    return { items: rows };
  });

  // Create a new organization (onboarding)
  app.post('/api/v1/orgs', { schema: { tags: ['organizations'] } }, async (req, reply) => {
    const db = requireDatabase(deps.db);
    const body = OrgCreateSchema.parse(req.body);
    let principalId: string;

    try {
      principalId = (await authenticateRequest(req, deps)).principalId;
    } catch (error: unknown) {
      if (!(error instanceof ApiHttpError) || error.code !== 'FORBIDDEN') throw error;

      const authorization = req.headers.authorization;
      if (!authorization?.startsWith('Bearer ')) throw error;
      const identity = await deps.verifyToken(authorization.slice('Bearer '.length).trim());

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
            displayName: 'Meero member',
            email: `${identity.clerkUserId}@clerk.local`,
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
      principalId = user.id;
    }

    const [existing] = await db
      .select({ id: organizations.id })
      .from(organizations)
      .where(eq(organizations.slug, body.slug))
      .limit(1);
    if (existing) {
      throw new ApiHttpError(409, 'IDEMPOTENCY_CONFLICT', 'An organization with this slug already exists.');
    }

    const [org] = await db
      .insert(organizations)
      .values({
        name: body.name,
        slug: body.slug,
        isDemo: false,
        status: 'active',
        settingsJson: {
          description: body.description ?? '',
          industry: body.industry ?? '',
          country: body.country ?? '',
          currencyCode: body.currencyCode,
          timezone: body.timezone,
          riskThreshold: 'medium',
          autoEscalateUnverified: true,
          retentionDays: 365,
          onboardingCompleted: true,
          simulationOnly: true,
        },
      })
      .returning();
    if (!org) throw new ApiHttpError(500, 'INTERNAL_ERROR', 'Failed to create organization.');

    await db.insert(departments).values([
      { organizationId: org.id, name: 'Finance', slug: 'finance' },
      { organizationId: org.id, name: 'Operations', slug: 'operations' },
    ]);

    await db.insert(memberships).values({
      organizationId: org.id,
      userId: principalId,
      status: 'active',
    });
    await db.insert(roleAssignments).values({
      organizationId: org.id,
      principalType: 'user',
      principalId,
      roleKey: 'org_owner',
      scopeType: 'org',
      approvalLimitMinor: 1_000_000n,
      currencyCode: body.currencyCode,
    });

    // Seed baseline template policy as draft so org reviews before activating
    const [pol] = await db
      .insert(policies)
      .values({
        organizationId: org.id,
        code: 'POL-EXP-001',
        title: 'Baseline Expense Reimbursement Policy',
        category: 'expense',
        status: 'draft',
      })
      .returning();
    if (pol) {
      await db.insert(policyVersions).values({
        organizationId: org.id,
        policyId: pol.id,
        versionNumber: 1,
        effectiveFrom: new Date(),
        contentMarkdown:
          '# Baseline Expense Policy\n\nReview thresholds and publish to activate evaluation.',
        rulesJson: { maxAutoApproveMinor: 50_000, currencyCode: body.currencyCode, requiresReceipt: true },
        authorityLevel: 100,
      });
    }

    await recordAuditEvent(db, {
      organizationId: org.id,
      correlationId: req.correlationId,
      actorType: 'user',
      actorId: principalId,
      action: 'organization.created',
      resourceType: 'organization',
      resourceId: org.id,
      outcome: 'success',
    });

    return reply.code(201).send(org);
  });

  app.get('/api/v1/org', { schema: { tags: ['organizations'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    const db = requireDatabase(deps.db);
    const [org] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.id, actor.organizationId))
      .limit(1);
    if (!org) throw new ApiHttpError(404, 'NOT_FOUND', 'Organization not found.');
    return {
      ...org,
      industry: typeof org.settingsJson.industry === 'string' ? org.settingsJson.industry : null,
      country: typeof org.settingsJson.country === 'string' ? org.settingsJson.country : null,
      currencyCode: typeof org.settingsJson.currencyCode === 'string' ? org.settingsJson.currencyCode : null,
      onboardingCompleted: org.settingsJson.onboardingCompleted === true,
    };
  });

  app.patch('/api/v1/org', { schema: { tags: ['organizations'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'organization:manage', actor.organizationId, actor.isDemoOrg);
    const db = requireDatabase(deps.db);
    const body = OrgUpdateSchema.parse(req.body);

    const [current] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.id, actor.organizationId))
      .limit(1);
    if (!current) throw new ApiHttpError(404, 'NOT_FOUND', 'Organization not found.');

    const mergedSettings = {
      ...current.settingsJson,
      ...(body.description !== undefined ? { description: body.description } : {}),
      ...(body.industry !== undefined ? { industry: body.industry } : {}),
      ...(body.country !== undefined ? { country: body.country } : {}),
      ...(body.currencyCode !== undefined ? { currencyCode: body.currencyCode } : {}),
      ...(body.timezone !== undefined ? { timezone: body.timezone } : {}),
      ...(body.riskThreshold !== undefined ? { riskThreshold: body.riskThreshold } : {}),
      ...(body.autoEscalateUnverified !== undefined
        ? { autoEscalateUnverified: body.autoEscalateUnverified }
        : {}),
      ...(body.retentionDays !== undefined ? { retentionDays: body.retentionDays } : {}),
      ...(body.onboardingCompleted !== undefined
        ? { onboardingCompleted: body.onboardingCompleted }
        : {}),
    };

    const [updated] = await db
      .update(organizations)
      .set({
        ...(body.name ? { name: body.name } : {}),
        settingsJson: mergedSettings,
        updatedAt: new Date(),
      })
      .where(eq(organizations.id, actor.organizationId))
      .returning();

    await recordAuditEvent(db, {
      organizationId: actor.organizationId,
      correlationId: req.correlationId,
      actorType: 'user',
      actorId: actor.principalId,
      action: 'organization.updated',
      resourceType: 'organization',
      resourceId: actor.organizationId,
      outcome: 'success',
    });

    return updated;
  });

  // Departments
  app.get('/api/v1/departments', { schema: { tags: ['organizations'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    const db = requireDatabase(deps.db);
    const items = await db
      .select()
      .from(departments)
      .where(eq(departments.organizationId, actor.organizationId))
      .orderBy(departments.name);
    return { items };
  });

  app.post('/api/v1/departments', { schema: { tags: ['organizations'] } }, async (req, reply) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'organization:manage', actor.organizationId, actor.isDemoOrg);
    const db = requireDatabase(deps.db);
    const body = DepartmentCreateSchema.parse(req.body);
    const slug = body.slug ?? slugify(body.name);

    const [created] = await db
      .insert(departments)
      .values({ organizationId: actor.organizationId, name: body.name, slug })
      .returning();
    if (!created) throw new ApiHttpError(500, 'INTERNAL_ERROR', 'Failed to create department.');

    await recordAuditEvent(db, {
      organizationId: actor.organizationId,
      correlationId: req.correlationId,
      actorType: 'user',
      actorId: actor.principalId,
      action: 'department.created',
      resourceType: 'department',
      resourceId: created.id,
      outcome: 'success',
      metadata: { name: created.name },
    });

    return reply.code(201).send(created);
  });

  app.delete<{ Params: { id: string } }>(
    '/api/v1/departments/:id',
    { schema: { tags: ['organizations'] } },
    async (req, reply) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'organization:manage', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid department ID.');
      const db = requireDatabase(deps.db);
      await db
        .delete(departments)
        .where(
          and(
            eq(departments.id, req.params.id),
            eq(departments.organizationId, actor.organizationId),
          ),
        );
      return reply.code(204).send();
    },
  );

  // Members & Roles
  app.get('/api/v1/members', { schema: { tags: ['organizations'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    const db = requireDatabase(deps.db);
    const memRows = await db
      .select({
        membershipId: memberships.id,
        userId: users.id,
        displayName: users.displayName,
        email: users.email,
        status: memberships.status,
        departmentId: memberships.departmentId,
        joinedAt: memberships.createdAt,
      })
      .from(memberships)
      .innerJoin(users, eq(memberships.userId, users.id))
      .where(eq(memberships.organizationId, actor.organizationId));

    const roleRows = await db
      .select()
      .from(roleAssignments)
      .where(
        and(
          eq(roleAssignments.organizationId, actor.organizationId),
          isNull(roleAssignments.revokedAt),
        ),
      );

    const items = memRows.map((m) => {
      const ra = roleRows.find((r) => r.principalId === m.userId);
      return {
        ...m,
        roleKey: ra?.roleKey ?? 'employee',
        scopeType: ra?.scopeType ?? 'own',
        approvalLimitMinor:
          ra?.approvalLimitMinor !== null && ra?.approvalLimitMinor !== undefined
            ? Number(ra.approvalLimitMinor)
            : null,
        currencyCode: ra?.currencyCode ?? 'USD',
      };
    });
    return { items };
  });

  app.patch<{ Params: { userId: string } }>(
    '/api/v1/members/:userId/role',
    { schema: { tags: ['organizations'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'organization:manage', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.userId)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid user ID.');
      const body = MemberRoleUpdateSchema.parse(req.body);
      const db = requireDatabase(deps.db);

      await db
        .update(roleAssignments)
        .set({ revokedAt: new Date() })
        .where(
          and(
            eq(roleAssignments.organizationId, actor.organizationId),
            eq(roleAssignments.principalId, req.params.userId),
            isNull(roleAssignments.revokedAt),
          ),
        );

      const [created] = await db
        .insert(roleAssignments)
        .values({
          organizationId: actor.organizationId,
          principalType: 'user',
          principalId: req.params.userId,
          roleKey: body.roleKey,
          scopeType: body.roleKey === 'employee' ? 'own' : 'org',
          approvalLimitMinor:
            body.approvalLimitMinor !== null && body.approvalLimitMinor !== undefined
              ? BigInt(body.approvalLimitMinor)
              : null,
          currencyCode: body.currencyCode ?? 'USD',
          grantedBy: actor.principalId,
        })
        .returning();

      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: 'member.role_updated',
        resourceType: 'user',
        resourceId: req.params.userId,
        outcome: 'success',
        metadata: { roleKey: body.roleKey },
      });

      return {
        ...created,
        approvalLimitMinor:
          created?.approvalLimitMinor !== null && created?.approvalLimitMinor !== undefined
            ? Number(created.approvalLimitMinor)
            : null,
      };
    },
  );

  // Invitations
  app.get('/api/v1/invitations', { schema: { tags: ['organizations'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    const db = requireDatabase(deps.db);
    const items = await db
      .select({
        id: invitations.id,
        email: invitations.email,
        roleKey: invitations.roleKey,
        status: invitations.status,
        expiresAt: invitations.expiresAt,
        createdAt: invitations.createdAt,
      })
      .from(invitations)
      .where(eq(invitations.organizationId, actor.organizationId))
      .orderBy(desc(invitations.createdAt));
    return { items };
  });

  app.post('/api/v1/invitations', { schema: { tags: ['organizations'] } }, async (req, reply) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'organization:manage', actor.organizationId, actor.isDemoOrg);
    const body = InvitationCreateSchema.parse(req.body);
    const db = requireDatabase(deps.db);

    const rawToken = `inv_${randomBytes(24).toString('hex')}`;
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const [created] = await db
      .insert(invitations)
      .values({
        organizationId: actor.organizationId,
        email: body.email.toLowerCase(),
        roleKey: body.roleKey,
        departmentId: body.departmentId ?? null,
        tokenHash,
        invitedBy: actor.principalId,
        expiresAt,
      })
      .returning();

    if (created) {
      await createNotification(db, {
        organizationId: actor.organizationId,
        type: 'invitation_sent',
        title: `Invitation created for ${body.email}`,
        message: `Assigned role: ${body.roleKey}. Link expires in 7 days.`,
        resourceType: 'invitation',
        resourceId: created.id,
      });
    }

    return reply.code(201).send({
      id: created?.id,
      email: created?.email,
      roleKey: created?.roleKey,
      status: created?.status,
      expiresAt: created?.expiresAt,
      acceptTokenOnce: rawToken,
    });
  });

  app.post<{ Params: { token: string } }>(
    '/api/v1/invitations/:token/accept',
    { schema: { tags: ['organizations'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      const db = requireDatabase(deps.db);
      const tokenHash = createHash('sha256').update(req.params.token).digest('hex');

      const [inv] = await db
        .select()
        .from(invitations)
        .where(and(eq(invitations.tokenHash, tokenHash), eq(invitations.status, 'pending')))
        .limit(1);
      if (!inv || inv.expiresAt.getTime() < Date.now()) {
        throw new ApiHttpError(404, 'NOT_FOUND', 'Invitation is invalid or expired.');
      }

      await db
        .insert(memberships)
        .values({
          organizationId: inv.organizationId,
          userId: actor.principalId,
          departmentId: inv.departmentId,
          status: 'active',
        })
        .onConflictDoNothing();

      await db
        .update(invitations)
        .set({ status: 'accepted', acceptedAt: new Date() })
        .where(eq(invitations.id, inv.id));

      return { accepted: true, organizationId: inv.organizationId, roleKey: inv.roleKey };
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/v1/invitations/:id',
    { schema: { tags: ['organizations'] } },
    async (req, reply) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'organization:manage', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid invitation ID.');
      const db = requireDatabase(deps.db);
      await db
        .update(invitations)
        .set({ status: 'revoked' })
        .where(
          and(
            eq(invitations.id, req.params.id),
            eq(invitations.organizationId, actor.organizationId),
          ),
        );
      return reply.code(204).send();
    },
  );
}
