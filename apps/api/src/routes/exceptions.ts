import { ExceptionCreateSchema } from '@meero/contracts';
import { and, desc, eq, exceptions, policies } from '@meero/database';
import type { MeeroFastifyApp } from '../app.js';
import { isUuid, recordAuditEvent, requireDatabase } from '../lib/audit.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

export function registerExceptionRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get('/api/v1/exceptions', { schema: { tags: ['exceptions'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'policy:read', actor.organizationId, actor.isDemoOrg);
    const db = requireDatabase(deps.db);

    const rows = await db
      .select()
      .from(exceptions)
      .where(eq(exceptions.organizationId, actor.organizationId))
      .orderBy(desc(exceptions.createdAt));

    const polRows = await db
      .select()
      .from(policies)
      .where(eq(policies.organizationId, actor.organizationId));

    return {
      items: rows.map((ex) => ({
        ...ex,
        policyCode: polRows.find((p) => p.id === ex.policyId)?.code ?? 'UNKNOWN',
        policyTitle: polRows.find((p) => p.id === ex.policyId)?.title ?? 'Policy',
      })),
    };
  });

  app.post('/api/v1/exceptions', { schema: { tags: ['exceptions'] } }, async (req, reply) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'exception:create', actor.organizationId, actor.isDemoOrg);
    const body = ExceptionCreateSchema.parse(req.body);
    const db = requireDatabase(deps.db);

    const [created] = await db
      .insert(exceptions)
      .values({
        organizationId: actor.organizationId,
        policyId: body.policyId,
        beneficiaryScope: body.beneficiaryScope,
        beneficiaryLabel: body.beneficiaryLabel,
        justification: body.justification,
        maxAmountMinor: body.maxAmountMinor ?? null,
        currencyCode: body.currencyCode,
        validFrom: new Date(body.validFrom),
        validTo: new Date(body.validTo),
        evidenceVersionId: body.evidenceVersionId ?? null,
        status: 'pending',
        requestedBy: actor.principalId,
      })
      .returning();

    if (created) {
      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: 'exception.requested',
        resourceType: 'exception',
        resourceId: created.id,
        outcome: 'success',
      });
    }

    return reply.code(201).send(created);
  });

  app.post<{ Params: { id: string } }>(
    '/api/v1/exceptions/:id/approve',
    { schema: { tags: ['exceptions'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'exception:approve', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid exception ID.');
      const db = requireDatabase(deps.db);

      const [updated] = await db
        .update(exceptions)
        .set({ status: 'active', approvedBy: actor.principalId, approvedAt: new Date() })
        .where(
          and(
            eq(exceptions.id, req.params.id),
            eq(exceptions.organizationId, actor.organizationId),
          ),
        )
        .returning();
      if (!updated) throw new ApiHttpError(404, 'NOT_FOUND', 'Exception not found.');

      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: 'exception.approved',
        resourceType: 'exception',
        resourceId: updated.id,
        outcome: 'success',
      });

      return updated;
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/v1/exceptions/:id/revoke',
    { schema: { tags: ['exceptions'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'exception:approve', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid exception ID.');
      const db = requireDatabase(deps.db);

      const [updated] = await db
        .update(exceptions)
        .set({ status: 'revoked', revokedAt: new Date() })
        .where(
          and(
            eq(exceptions.id, req.params.id),
            eq(exceptions.organizationId, actor.organizationId),
          ),
        )
        .returning();
      if (!updated) throw new ApiHttpError(404, 'NOT_FOUND', 'Exception not found.');
      return updated;
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/v1/exceptions/:id',
    { schema: { tags: ['exceptions'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'exception:approve', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid exception ID.');
      const db = requireDatabase(deps.db);

      const [deleted] = await db
        .delete(exceptions)
        .where(
          and(
            eq(exceptions.id, req.params.id),
            eq(exceptions.organizationId, actor.organizationId),
          ),
        )
        .returning();
      if (!deleted) throw new ApiHttpError(404, 'NOT_FOUND', 'Exception not found.');

      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: 'exception.deleted',
        resourceType: 'exception',
        resourceId: deleted.id,
        outcome: 'success',
      });

      return { deleted: true, id: deleted.id };
    },
  );
}
