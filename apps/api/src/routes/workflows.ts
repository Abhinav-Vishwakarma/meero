import { WorkflowCreateSchema, WorkflowUpdateSchema } from '@meero/contracts';
import { and, desc, eq, workflowExecutions, workflows } from '@meero/database';
import type { MeeroFastifyApp } from '../app.js';
import { isUuid, recordAuditEvent, requireDatabase } from '../lib/audit.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

export function registerWorkflowRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get('/api/v1/workflows', { schema: { tags: ['workflows'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'policy:read', actor.organizationId, actor.isDemoOrg);
    const db = requireDatabase(deps.db);
    const items = await db
      .select()
      .from(workflows)
      .where(eq(workflows.organizationId, actor.organizationId))
      .orderBy(desc(workflows.updatedAt));
    return { items };
  });

  app.post('/api/v1/workflows', { schema: { tags: ['workflows'] } }, async (req, reply) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'policy:create', actor.organizationId, actor.isDemoOrg);
    const body = WorkflowCreateSchema.parse(req.body);
    const db = requireDatabase(deps.db);

    const [created] = await db
      .insert(workflows)
      .values({
        organizationId: actor.organizationId,
        name: body.name,
        description: body.description,
        triggerType: body.triggerType,
        nodesJson: body.nodes,
        edgesJson: body.edges,
        status: 'draft',
        createdBy: actor.principalId,
      })
      .returning();

    return reply.code(201).send(created);
  });

  app.patch<{ Params: { id: string } }>(
    '/api/v1/workflows/:id',
    { schema: { tags: ['workflows'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:update', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid workflow ID.');
      const body = WorkflowUpdateSchema.parse(req.body);
      const db = requireDatabase(deps.db);

      const [updated] = await db
        .update(workflows)
        .set({
          ...(body.name ? { name: body.name } : {}),
          ...(body.description !== undefined ? { description: body.description } : {}),
          ...(body.triggerType ? { triggerType: body.triggerType } : {}),
          ...(body.nodes ? { nodesJson: body.nodes } : {}),
          ...(body.edges ? { edgesJson: body.edges } : {}),
          updatedAt: new Date(),
        })
        .where(
          and(eq(workflows.id, req.params.id), eq(workflows.organizationId, actor.organizationId)),
        )
        .returning();
      if (!updated) throw new ApiHttpError(404, 'NOT_FOUND', 'Workflow not found.');
      return updated;
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/v1/workflows/:id/publish',
    { schema: { tags: ['workflows'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:publish', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid workflow ID.');
      const db = requireDatabase(deps.db);
      const [updated] = await db
        .update(workflows)
        .set({ status: 'active', publishedAt: new Date(), updatedAt: new Date() })
        .where(
          and(eq(workflows.id, req.params.id), eq(workflows.organizationId, actor.organizationId)),
        )
        .returning();
      if (!updated) throw new ApiHttpError(404, 'NOT_FOUND', 'Workflow not found.');
      return updated;
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/v1/workflows/:id/simulate',
    { schema: { tags: ['workflows'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'simulation:execute', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid workflow ID.');
      const db = requireDatabase(deps.db);

      const [wf] = await db
        .select()
        .from(workflows)
        .where(and(eq(workflows.id, req.params.id), eq(workflows.organizationId, actor.organizationId)))
        .limit(1);
      if (!wf) throw new ApiHttpError(404, 'NOT_FOUND', 'Workflow not found.');

      const steps = wf.nodesJson.map((node, idx) => ({
        step: idx + 1,
        nodeId: String(node.id ?? idx + 1),
        label: String((node.data as { label?: string } | undefined)?.label ?? 'Step'),
        status: 'simulated_ok',
      }));

      const [exec] = await db
        .insert(workflowExecutions)
        .values({
          organizationId: actor.organizationId,
          workflowId: wf.id,
          simulated: true,
          status: 'completed',
          stepsJson: steps,
          triggeredBy: actor.principalId,
        })
        .returning();

      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: 'workflow.simulated',
        resourceType: 'workflow',
        resourceId: wf.id,
        outcome: 'success',
      });

      return exec;
    },
  );
}
