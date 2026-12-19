import { randomUUID } from 'node:crypto';
import { ConversationCreateSchema, ConversationMessageCreateSchema } from '@meero/contracts';
import {
  and,
  approvalTasks,
  asc,
  conversations,
  decisionRequests,
  decisions,
  desc,
  eq,
  evidenceItems,
  evidenceVersions,
  exceptions,
  inArray,
  messages,
  policies,
  policyVersions,
} from '@meero/database';
import type { MeeroFastifyApp } from '../app.js';
import {
  createNotification,
  isUuid,
  mapEvidenceSourceType,
  recordAuditEvent,
  requireDatabase,
} from '../lib/audit.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

function inferAmountMinor(text: string): number {
  const match = /\$\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/.exec(text);
  if (!match) return 0;
  const numeric = Number.parseFloat((match[1] ?? '0').replace(/,/g, ''));
  return Number.isFinite(numeric) && numeric >= 0 ? Math.round(numeric * 100) : 0;
}

function inferCategory(text: string): 'expense' | 'refund' | 'purchase' {
  const lower = text.toLowerCase();
  if (lower.includes('refund') || lower.includes('chargeback')) return 'refund';
  if (lower.includes('purchase') || lower.includes('vendor') || lower.includes('procurement')) {
    return 'purchase';
  }
  return 'expense';
}

export function registerConversationRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get('/api/v1/conversations', { schema: { tags: ['conversations'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'request:read', actor.organizationId, actor.isDemoOrg);
    const db = requireDatabase(deps.db);
    const items = await db
      .select()
      .from(conversations)
      .where(eq(conversations.organizationId, actor.organizationId))
      .orderBy(desc(conversations.pinned), desc(conversations.updatedAt));
    return { items };
  });

  app.post('/api/v1/conversations', { schema: { tags: ['conversations'] } }, async (req, reply) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'request:create', actor.organizationId, actor.isDemoOrg);
    const body = ConversationCreateSchema.parse(req.body ?? {});
    const db = requireDatabase(deps.db);
    const [created] = await db
      .insert(conversations)
      .values({
        organizationId: actor.organizationId,
        userId: actor.principalId,
        title: body.title ?? 'New Decision Request',
      })
      .returning();
    return reply.code(201).send(created);
  });

  app.get<{ Params: { id: string } }>(
    '/api/v1/conversations/:id',
    { schema: { tags: ['conversations'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'request:read', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid conversation ID.');
      const db = requireDatabase(deps.db);

      const [conv] = await db
        .select()
        .from(conversations)
        .where(
          and(
            eq(conversations.id, req.params.id),
            eq(conversations.organizationId, actor.organizationId),
          ),
        )
        .limit(1);
      if (!conv) throw new ApiHttpError(404, 'NOT_FOUND', 'Conversation not found.');

      const msgRows = await db
        .select()
        .from(messages)
        .where(
          and(
            eq(messages.conversationId, conv.id),
            eq(messages.organizationId, actor.organizationId),
          ),
        )
        .orderBy(asc(messages.createdAt));

      return { ...conv, messages: msgRows };
    },
  );

  app.patch<{ Params: { id: string }; Body: { title?: string; pinned?: boolean } }>(
    '/api/v1/conversations/:id',
    { schema: { tags: ['conversations'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'request:create', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid conversation ID.');
      const db = requireDatabase(deps.db);
      const [updated] = await db
        .update(conversations)
        .set({
          ...(req.body?.title ? { title: req.body.title.slice(0, 160) } : {}),
          ...(req.body?.pinned !== undefined ? { pinned: Boolean(req.body.pinned) } : {}),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(conversations.id, req.params.id),
            eq(conversations.organizationId, actor.organizationId),
          ),
        )
        .returning();
      if (!updated) throw new ApiHttpError(404, 'NOT_FOUND', 'Conversation not found.');
      return updated;
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/v1/conversations/:id',
    { schema: { tags: ['conversations'] } },
    async (req, reply) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'request:create', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid conversation ID.');
      const db = requireDatabase(deps.db);
      await db
        .delete(conversations)
        .where(
          and(
            eq(conversations.id, req.params.id),
            eq(conversations.organizationId, actor.organizationId),
          ),
        );
      return reply.code(204).send();
    },
  );

  // Send message, retrieve org's ACTIVE policies + evidence, evaluate deterministically, persist everything
  app.post<{ Params: { id: string } }>(
    '/api/v1/conversations/:id/messages',
    { schema: { tags: ['conversations'] } },
    async (req, reply) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'request:create', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid conversation ID.');
      const body = ConversationMessageCreateSchema.parse(req.body);
      const db = requireDatabase(deps.db);

      const [conv] = await db
        .select()
        .from(conversations)
        .where(
          and(
            eq(conversations.id, req.params.id),
            eq(conversations.organizationId, actor.organizationId),
          ),
        )
        .limit(1);
      if (!conv) throw new ApiHttpError(404, 'NOT_FOUND', 'Conversation not found.');

      const amountMinor = body.amountMinor ?? inferAmountMinor(body.content);
      const currencyCode = body.currencyCode ?? 'USD';
      const category =
        body.category === 'access' || body.category === 'payment_verification'
          ? 'expense'
          : (body.category ?? inferCategory(body.content));

      // Save user message
      const [userMsg] = await db
        .insert(messages)
        .values({
          organizationId: actor.organizationId,
          conversationId: conv.id,
          role: 'user',
          content: body.content,
          partsJson: {
            amountMinor,
            currencyCode,
            evidenceItemIds: body.evidenceItemIds ?? [],
            ...(body.missingInfoResponse ? { missingInfoResponse: body.missingInfoResponse } : {}),
          },
        })
        .returning();

      const runId = randomUUID();
      await deps.eventHub.registerRun(runId, actor.organizationId);
      await deps.eventHub.publish({
        runId,
        eventType: 'run.started',
        status: 'in_progress',
        message: 'Evaluating request against active organization policies.',
      });

      // Retrieve org's ACTIVE policies from PostgreSQL
      const activePolicies = await db
        .select()
        .from(policies)
        .where(
          and(
            eq(policies.organizationId, actor.organizationId),
            eq(policies.status, 'active'),
          ),
        );

      const activeVersionIds = activePolicies
        .map((p) => p.activeVersionId)
        .filter((id): id is string => Boolean(id));
      const pVersions =
        activeVersionIds.length > 0
          ? await db
              .select()
              .from(policyVersions)
              .where(inArray(policyVersions.id, activeVersionIds))
          : [];

      const policyInputs = activePolicies.map((pol) => {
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
          status: 'active' as const,
          effectiveFrom: ver?.effectiveFrom.toISOString() ?? '2026-01-01T00:00:00.000Z',
          maxAmountMinor: rules.maxAutoApproveMinor ?? 50_000,
          currencyCode: rules.currencyCode ?? 'USD',
          requiresReceipt: rules.requiresReceipt ?? true,
          requiredEvidenceTypes: [],
        };
      });

      await deps.eventHub.publish({
        runId,
        eventType: 'policy.resolved',
        status: 'completed',
        message: `Loaded ${policyInputs.length} active organization policy version(s).`,
      });

      // Retrieve attached evidence items (tenant-scoped)
      const attachedIds = body.evidenceItemIds ?? [];
      const evItems =
        attachedIds.length > 0
          ? await db
              .select()
              .from(evidenceItems)
              .where(
                and(
                  eq(evidenceItems.organizationId, actor.organizationId),
                  inArray(evidenceItems.id, attachedIds),
                ),
              )
          : [];
      const evVersionIds = evItems
        .map((e) => e.currentVersionId)
        .filter((id): id is string => Boolean(id));
      const evVersions =
        evVersionIds.length > 0
          ? await db
              .select()
              .from(evidenceVersions)
              .where(inArray(evidenceVersions.id, evVersionIds))
          : [];

      const evidenceInputs = evItems.map((item) => {
        const ver = evVersions.find((v) => v.id === item.currentVersionId);
        const extracted = (ver?.extractedDataJson ?? {}) as {
          label?: string;
          amountMinor?: number;
          currencyCode?: string;
          receiptPresent?: boolean;
        };
        return {
          versionId: ver?.id ?? item.id,
          sourceType: mapEvidenceSourceType(item.sourceType),
          scanStatus: (ver?.scanStatus === 'verified' ? 'verified' : 'pending') as
            | 'verified'
            | 'pending',
          label: extracted.label ?? ver?.originalFilename ?? 'Uploaded evidence',
          facts: {
            amountMinor: extracted.amountMinor ?? amountMinor,
            currencyCode: extracted.currencyCode ?? currencyCode,
            receiptPresent: extracted.receiptPresent ?? true,
          },
        };
      });

      // Load active approved exceptions
      const activeExceptions = await db
        .select()
        .from(exceptions)
        .where(
          and(
            eq(exceptions.organizationId, actor.organizationId),
            eq(exceptions.status, 'active'),
          ),
        );
      const exceptionInputs = activeExceptions.map((ex) => {
        const matchingPol = activePolicies.find((p) => p.id === ex.policyId);
        return {
          id: ex.id,
          policyCode: matchingPol?.code ?? 'POL-GEN',
          maxAmountMinor: ex.maxAmountMinor ?? 100_000,
          currencyCode: ex.currencyCode,
          startsAt: ex.validFrom.toISOString(),
          expiresAt: ex.validTo.toISOString(),
          revoked: false,
        };
      });

      await deps.eventHub.publish({
        runId,
        eventType: 'evidence.verifying',
        status: 'in_progress',
        message: `Inspecting ${evidenceInputs.length} attached evidence record(s).`,
      });

      // Optional Gemini Decision 2 advisory signals
      let advisorySignals = undefined;
      let modelUsage = undefined;
      if (deps.evaluateSemanticSignals) {
        try {
          const sem = await deps.evaluateSemanticSignals(body.content);
          advisorySignals = sem.signals;
          modelUsage = sem.usage;
          if (sem.usage) deps.metrics.recordModelUsage(sem.usage);
        } catch (err: unknown) {
          req.log.warn(
            { errName: err instanceof Error ? err.name : 'UnknownError' },
            'Advisory Decisions API call degraded to deterministic evaluation',
          );
        }
      }

      // Create or reuse decision request row
      const [reqRow] = await db
        .insert(decisionRequests)
        .values({
          organizationId: actor.organizationId,
          departmentId: actor.departmentId ?? null,
          requesterId: actor.principalId,
          conversationId: conv.id,
          title: body.content.slice(0, 100),
          description: body.content,
          category,
          actionType: category === 'refund' ? 'issue_refund' : 'reimburse_expense',
          targetResource: `conv-${conv.id.slice(0, 8)}`,
          amountMinor,
          currencyCode,
          evidenceItemIdsJson: attachedIds,
          status: 'evaluating',
        })
        .returning();
      if (!reqRow) throw new ApiHttpError(500, 'INTERNAL_ERROR', 'Failed to persist request.');

      await deps.eventHub.publish({
        runId,
        eventType: 'rule.evaluating',
        status: 'in_progress',
        message: 'Running deterministic policy evaluation.',
      });

      const claimsPriorApproval =
        /ceo|vp|manager|director/i.test(body.content) &&
        /approved|said ok|verbally/i.test(body.content);

      const result = deps.evaluateDecision(
        {
          requestId: reqRow.id,
          organizationId: actor.organizationId,
          category,
          actionType: reqRow.actionType,
          targetResource: reqRow.targetResource,
          money: { amountMinor, currencyCode },
          requesterMessage: body.content,
          claims: claimsPriorApproval
            ? [{ id: 'claim-auth', claimText: 'Claims prior verbal approval', claimsPriorApproval: true }]
            : [],
          evidence: evidenceInputs,
          policies: policyInputs,
          exceptions: exceptionInputs,
        },
        advisorySignals,
      );

      await deps.eventHub.publish({
        runId,
        eventType: 'decision.completed',
        status: 'completed',
        message: `Decision completed: ${result.decision} (simulated).`,
      });
      const events = await deps.eventHub.listAfter(runId, 0);

      // Persist immutable decision
      const [decisionRow] = await db
        .insert(decisions)
        .values({
          organizationId: actor.organizationId,
          requestId: reqRow.id,
          runId,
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
          advisorySignalsJson: (advisorySignals as unknown as Record<string, unknown>) ?? null,
          simulatedActionJson: result.simulatedAction as unknown as Record<string, unknown>,
          modelUsageJson: (modelUsage as unknown as Record<string, unknown>) ?? null,
          eventsJson: events as unknown as Array<Record<string, unknown>>,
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

      await db
        .update(decisionRequests)
        .set({
          status: nextStatus,
          currentDecisionId: decisionRow?.id ?? null,
          updatedAt: new Date(),
        })
        .where(eq(decisionRequests.id, reqRow.id));

      // Create human approval task if escalated
      if (result.decision === 'escalate' && decisionRow) {
        await db.insert(approvalTasks).values({
          organizationId: actor.organizationId,
          requestId: reqRow.id,
          decisionId: decisionRow.id,
          requesterId: actor.principalId,
          assignedRole: 'reviewer',
          amountMinor,
          currencyCode,
          status: 'pending',
        });
        await createNotification(db, {
          organizationId: actor.organizationId,
          type: 'approval_required',
          title: `Escalation requires review: ${reqRow.title}`,
          message: result.reasonSummary,
          resourceType: 'request',
          resourceId: reqRow.id,
        });
      }

      // Persist assistant message linked to request & decision
      const [assistantMsg] = await db
        .insert(messages)
        .values({
          organizationId: actor.organizationId,
          conversationId: conv.id,
          role: 'assistant',
          content: result.reasonSummary,
          partsJson: {
            decision: result,
            events,
            ...(advisorySignals ? { advisorySignals } : {}),
            ...(modelUsage ? { modelUsage } : {}),
          },
          requestId: reqRow.id,
          decisionId: decisionRow?.id ?? null,
        })
        .returning();

      // Update conversation title if default
      await db
        .update(conversations)
        .set({
          title:
            conv.title === 'New Decision Request' ? body.content.slice(0, 72) : conv.title,
          updatedAt: new Date(),
        })
        .where(eq(conversations.id, conv.id));

      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: `decision.${result.decision}`,
        resourceType: 'decision_request',
        resourceId: reqRow.id,
        outcome: 'success',
        metadata: { decisionId: decisionRow?.id, riskLevel: result.riskLevel },
      });

      return reply.code(201).send({
        userMessage: userMsg,
        assistantMessage: assistantMsg,
        request: reqRow,
        decisionId: decisionRow?.id,
        runId,
        correlationId: req.correlationId,
        events,
        ...(advisorySignals ? { advisorySignals } : {}),
        ...(modelUsage ? { modelUsage } : {}),
        ...result,
      });
    },
  );
}
