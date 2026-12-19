import { ApprovalActionSchema } from '@meero/contracts';
import { and, approvalTasks, decisionRequests, desc, eq } from '@meero/database';
import type { MeeroFastifyApp } from '../app.js';
import { createNotification, isUuid, recordAuditEvent, requireDatabase } from '../lib/audit.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

export function registerApprovalRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get('/api/v1/approvals', { schema: { tags: ['approvals'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'request:review', actor.organizationId, actor.isDemoOrg);
    const db = requireDatabase(deps.db);

    const tasks = await db
      .select()
      .from(approvalTasks)
      .where(eq(approvalTasks.organizationId, actor.organizationId))
      .orderBy(desc(approvalTasks.createdAt));

    const requests = await db
      .select()
      .from(decisionRequests)
      .where(eq(decisionRequests.organizationId, actor.organizationId));

    return {
      items: tasks.map((t) => ({
        ...t,
        request: requests.find((r) => r.id === t.requestId) ?? null,
      })),
    };
  });

  app.post<{ Params: { id: string } }>(
    '/api/v1/approvals/:id/act',
    { schema: { tags: ['approvals'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'request:review', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid approval ID.');
      const body = ApprovalActionSchema.parse(req.body);
      const db = requireDatabase(deps.db);

      const [task] = await db
        .select()
        .from(approvalTasks)
        .where(
          and(
            eq(approvalTasks.id, req.params.id),
            eq(approvalTasks.organizationId, actor.organizationId),
          ),
        )
        .limit(1);
      if (!task) throw new ApiHttpError(404, 'NOT_FOUND', 'Approval task not found.');

      // Enforce Separation of Duties outside demo_superuser self-test notice
      if (
        !actor.isDemoOrg &&
        task.requesterId === actor.principalId &&
        body.action === 'approve'
      ) {
        throw new ApiHttpError(
          403,
          'FORBIDDEN',
          'Separation of duties violation: requesters cannot approve their own requests.',
        );
      }

      // Check integer minor-unit approval limit when approving
      if (
        body.action === 'approve' &&
        actor.approvalLimitMinor !== undefined &&
        BigInt(task.amountMinor) > actor.approvalLimitMinor
      ) {
        throw new ApiHttpError(
          403,
          'FORBIDDEN',
          `Amount exceeds your authorized approval limit (${(Number(actor.approvalLimitMinor) / 100).toFixed(2)} ${actor.currencyCode ?? 'USD'}).`,
        );
      }

      const nextStatus =
        body.action === 'approve'
          ? 'approved'
          : body.action === 'reject'
            ? 'rejected'
            : body.action === 'request_info'
              ? 'request_info'
              : 'escalated';

      const [updated] = await db
        .update(approvalTasks)
        .set({
          status: nextStatus,
          notes: body.notes ?? null,
          actedBy: actor.principalId,
          actedAt: new Date(),
        })
        .where(eq(approvalTasks.id, task.id))
        .returning();

      await db
        .update(decisionRequests)
        .set({ status: nextStatus, updatedAt: new Date() })
        .where(eq(decisionRequests.id, task.requestId));

      await createNotification(db, {
        organizationId: actor.organizationId,
        recipientUserId: task.requesterId,
        type: 'approval_completed',
        title: `Review decision: ${nextStatus}`,
        message: body.notes || `Your request was marked ${nextStatus} by a reviewer.`,
        resourceType: 'request',
        resourceId: task.requestId,
      });

      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: `approval.${body.action}`,
        resourceType: 'approval_task',
        resourceId: task.id,
        outcome: 'success',
        metadata: { requestId: task.requestId, amountMinor: task.amountMinor },
      });

      return updated;
    },
  );
}
