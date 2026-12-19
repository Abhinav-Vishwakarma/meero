import { randomUUID } from 'node:crypto';
import { RequestCreateSchema, RequestResubmitSchema } from '@meero/contracts';
import {
  and,
  approvalTasks,
  decisionRequests,
  decisions,
  desc,
  eq,
  evidenceItems,
  evidenceVersions,
  inArray,
  policies,
  policyVersions,
} from '@meero/database';
import type { MeeroFastifyApp } from '../app.js';
import { isUuid, mapEvidenceSourceType, recordAuditEvent, requireDatabase } from '../lib/audit.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

export function registerRequestRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get<{ Querystring: { status?: string } }>(
    '/api/v1/requests',
    { schema: { tags: ['requests'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'request:read', actor.organizationId, actor.isDemoOrg);
      const db = requireDatabase(deps.db);

      const rows = await db
        .select()
        .from(decisionRequests)
        .where(eq(decisionRequests.organizationId, actor.organizationId))
        .orderBy(desc(decisionRequests.createdAt));

      const decRows = await db
        .select()
        .from(decisions)
        .where(eq(decisions.organizationId, actor.organizationId));

      const items = rows
        .filter((r) => (!req.query.status ? true : r.status === req.query.status))
        .map((r) => ({
          ...r,
          currentDecision: decRows.find((d) => d.id === r.currentDecisionId) ?? null,
        }));

      return { items };
    },
  );

  app.get<{ Params: { id: string } }>(
    '/api/v1/requests/:id',
    { schema: { tags: ['requests'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'request:read', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid request ID.');
      const db = requireDatabase(deps.db);

      const [row] = await db
        .select()
        .from(decisionRequests)
        .where(
          and(
            eq(decisionRequests.id, req.params.id),
            eq(decisionRequests.organizationId, actor.organizationId),
          ),
        )
        .limit(1);
      if (!row) throw new ApiHttpError(404, 'NOT_FOUND', 'Request not found.');

      const history = await db
        .select()
        .from(decisions)
        .where(
          and(eq(decisions.requestId, row.id), eq(decisions.organizationId, actor.organizationId)),
        )
        .orderBy(desc(decisions.createdAt));

      return { ...row, decisions: history };
    },
  );

  app.post('/api/v1/requests', { schema: { tags: ['requests'] } }, async (req, reply) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'request:create', actor.organizationId, actor.isDemoOrg);
    const body = RequestCreateSchema.parse(req.body);
    const db = requireDatabase(deps.db);

    const [created] = await db
      .insert(decisionRequests)
      .values({
        organizationId: actor.organizationId,
        departmentId: actor.departmentId ?? null,
        requesterId: actor.principalId,
        title: body.title,
        description: body.description,
        category: body.category,
        actionType: body.category === 'refund' ? 'issue_refund' : 'reimburse_expense',
        targetResource: body.targetResource,
        amountMinor: body.amountMinor,
        currencyCode: body.currencyCode,
        evidenceItemIdsJson: body.evidenceItemIds,
        status: body.submitImmediately ? 'submitted' : 'draft',
      })
      .returning();

    return reply.code(201).send(created);
  });

  app.post<{ Params: { id: string } }>(
    '/api/v1/requests/:id/resubmit',
    { schema: { tags: ['requests'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'request:create', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid request ID.');
      const body = RequestResubmitSchema.parse(req.body);
      const db = requireDatabase(deps.db);

      const [existing] = await db
        .select()
        .from(decisionRequests)
        .where(
          and(
            eq(decisionRequests.id, req.params.id),
            eq(decisionRequests.organizationId, actor.organizationId),
          ),
        )
        .limit(1);
      if (!existing) throw new ApiHttpError(404, 'NOT_FOUND', 'Request not found.');

      const evidenceIds = body.evidenceItemIds ?? existing.evidenceItemIdsJson;
      const amountMinor = body.amountMinor ?? existing.amountMinor;
      const currencyCode = body.currencyCode ?? existing.currencyCode;

      const activePolicies = await db
        .select()
        .from(policies)
        .where(
          and(eq(policies.organizationId, actor.organizationId), eq(policies.status, 'active')),
        );
      const pvIds = activePolicies.map((p) => p.activeVersionId).filter((v): v is string => Boolean(v));
      const pVersions =
        pvIds.length > 0
          ? await db.select().from(policyVersions).where(inArray(policyVersions.id, pvIds))
          : [];

      const evItems =
        evidenceIds.length > 0
          ? await db
              .select()
              .from(evidenceItems)
              .where(
                and(
                  eq(evidenceItems.organizationId, actor.organizationId),
                  inArray(evidenceItems.id, evidenceIds),
                ),
              )
          : [];
      const evIds = evItems.map((e) => e.currentVersionId).filter((v): v is string => Boolean(v));
      const evVersions =
        evIds.length > 0
          ? await db.select().from(evidenceVersions).where(inArray(evidenceVersions.id, evIds))
          : [];

      const result = deps.evaluateDecision({
        requestId: existing.id,
        organizationId: actor.organizationId,
        category: existing.category,
        actionType: existing.actionType,
        targetResource: existing.targetResource,
        money: { amountMinor, currencyCode },
        requesterMessage: `${existing.description}\nFollow-up: ${body.message}`,
        claims: [],
        evidence: evItems.map((item) => {
          const ver = evVersions.find((v) => v.id === item.currentVersionId);
          return {
            versionId: ver?.id ?? item.id,
            sourceType: mapEvidenceSourceType(item.sourceType),
            scanStatus: ver?.scanStatus === 'verified' ? 'verified' : 'pending',
            label: ver?.originalFilename ?? 'Evidence',
            facts: { amountMinor, currencyCode, receiptPresent: true },
          };
        }),
        policies: activePolicies.map((pol) => {
          const ver = pVersions.find((v) => v.id === pol.activeVersionId);
          const rules = (ver?.rulesJson ?? {}) as {
            maxAutoApproveMinor?: number;
            currencyCode?: string;
            requiresReceipt?: boolean;
          };
          return {
            policyVersionId: ver?.id ?? pol.id,
            policyCode: pol.code,
            category: pol.category,
            status: 'active',
            effectiveFrom: ver?.effectiveFrom.toISOString() ?? '2026-01-01T00:00:00.000Z',
            maxAmountMinor: rules.maxAutoApproveMinor ?? 50_000,
            currencyCode: rules.currencyCode ?? 'USD',
            requiresReceipt: rules.requiresReceipt ?? true,
            requiredEvidenceTypes: [],
          };
        }),
        exceptions: [],
      });

      const [dec] = await db
        .insert(decisions)
        .values({
          organizationId: actor.organizationId,
          requestId: existing.id,
          runId: randomUUID(),
          correlationId: req.correlationId,
          outcome: result.decision,
          reasonSummary: result.reasonSummary,
          reasonCodesJson: result.reasonCodes,
          riskLevel: result.riskLevel,
          policyVersionIdsJson: result.policyVersionIds,
          evidenceVersionIdsJson: result.evidenceVersionIds,
          ruleEvaluationsJson: result.ruleEvaluations as unknown as Array<Record<string, unknown>>,
          missingFieldsJson: result.ruleEvaluations
            .filter((r) => r.outcome === 'needs_info')
            .map((r) => r.reasonCode),
          simulatedActionJson: result.simulatedAction as unknown as Record<string, unknown>,
        })
        .returning();

      const nextStatus =
        result.decision === 'approve'
          ? 'approved'
          : result.decision === 'reject'
            ? 'rejected'
            : result.decision === 'request_info'
              ? 'request_info'
              : 'escalated';

      const [updated] = await db
        .update(decisionRequests)
        .set({
          amountMinor,
          currencyCode,
          evidenceItemIdsJson: evidenceIds,
          status: nextStatus,
          currentDecisionId: dec?.id ?? null,
          updatedAt: new Date(),
        })
        .where(eq(decisionRequests.id, existing.id))
        .returning();

      if (result.decision === 'escalate' && dec) {
        await db.insert(approvalTasks).values({
          organizationId: actor.organizationId,
          requestId: existing.id,
          decisionId: dec.id,
          requesterId: actor.principalId,
          assignedRole: 'reviewer',
          amountMinor,
          currencyCode,
          status: 'pending',
        });
      }

      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: 'request.resubmitted',
        resourceType: 'decision_request',
        resourceId: existing.id,
        outcome: 'success',
        metadata: { nextOutcome: result.decision },
      });

      return { request: updated, decision: dec };
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/v1/requests/:id/withdraw',
    { schema: { tags: ['requests'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'request:create', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid request ID.');
      const db = requireDatabase(deps.db);
      const [updated] = await db
        .update(decisionRequests)
        .set({ status: 'withdrawn', withdrawnAt: new Date(), updatedAt: new Date() })
        .where(
          and(
            eq(decisionRequests.id, req.params.id),
            eq(decisionRequests.organizationId, actor.organizationId),
          ),
        )
        .returning();
      if (!updated) throw new ApiHttpError(404, 'NOT_FOUND', 'Request not found.');
      return updated;
    },
  );

  // Decisions list & detail
  app.get('/api/v1/decisions', { schema: { tags: ['decisions'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'request:read', actor.organizationId, actor.isDemoOrg);
    const db = requireDatabase(deps.db);
    const items = await db
      .select()
      .from(decisions)
      .where(eq(decisions.organizationId, actor.organizationId))
      .orderBy(desc(decisions.createdAt))
      .limit(100);
    return { items };
  });

  app.get<{ Params: { id: string } }>(
    '/api/v1/decisions/:id',
    { schema: { tags: ['decisions'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'request:read', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid decision ID.');
      const db = requireDatabase(deps.db);
      const [dec] = await db
        .select()
        .from(decisions)
        .where(and(eq(decisions.id, req.params.id), eq(decisions.organizationId, actor.organizationId)))
        .limit(1);
      if (!dec) throw new ApiHttpError(404, 'NOT_FOUND', 'Decision not found.');
      return dec;
    },
  );
}
