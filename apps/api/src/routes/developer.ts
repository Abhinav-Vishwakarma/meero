import { createHash, randomBytes } from 'node:crypto';
import {
  ApiKeyCreateSchema,
  ServiceAgentCreateSchema,
  ServiceAgentUpdateSchema,
  WebhookCreateSchema,
} from '@meero/contracts';
import { and, apiKeys, desc, eq, serviceAccounts, webhookDeliveries, webhooks } from '@meero/database';
import type { MeeroFastifyApp } from '../app.js';
import { isUuid, recordAuditEvent, requireDatabase } from '../lib/audit.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

export function registerDeveloperRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  // API Keys
  app.get('/api/v1/api-keys', { schema: { tags: ['developer'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'agent:manage', actor.organizationId, actor.isDemoOrg);
    const db = requireDatabase(deps.db);
    const items = await db
      .select({
        id: apiKeys.id,
        name: apiKeys.name,
        keyPrefix: apiKeys.keyPrefix,
        scopesJson: apiKeys.scopesJson,
        expiresAt: apiKeys.expiresAt,
        lastUsedAt: apiKeys.lastUsedAt,
        revokedAt: apiKeys.revokedAt,
        createdAt: apiKeys.createdAt,
      })
      .from(apiKeys)
      .where(eq(apiKeys.organizationId, actor.organizationId))
      .orderBy(desc(apiKeys.createdAt));
    return { items };
  });

  app.post('/api/v1/api-keys', { schema: { tags: ['developer'] } }, async (req, reply) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'agent:manage', actor.organizationId, actor.isDemoOrg);
    const body = ApiKeyCreateSchema.parse(req.body);
    const db = requireDatabase(deps.db);

    const rawKey = `mrk_${randomBytes(24).toString('hex')}`;
    const keyPrefix = rawKey.slice(0, 12);
    const keyHash = createHash('sha256').update(rawKey).digest('hex');
    const expiresAt = new Date(Date.now() + body.expiresInDays * 24 * 60 * 60 * 1000);

    const [created] = await db
      .insert(apiKeys)
      .values({
        organizationId: actor.organizationId,
        name: body.name,
        keyPrefix,
        keyHash,
        scopesJson: body.scopes,
        createdBy: actor.principalId,
        expiresAt,
      })
      .returning();

    if (created) {
      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: 'api_key.created',
        resourceType: 'api_key',
        resourceId: created.id,
        outcome: 'success',
        metadata: { keyPrefix },
      });
    }

    return reply.code(201).send({
      id: created?.id,
      name: created?.name,
      keyPrefix,
      scopes: created?.scopesJson,
      expiresAt: created?.expiresAt,
      secretShownOnce: rawKey,
    });
  });

  app.delete<{ Params: { id: string } }>(
    '/api/v1/api-keys/:id',
    { schema: { tags: ['developer'] } },
    async (req, reply) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'agent:manage', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid API key ID.');
      const db = requireDatabase(deps.db);
      await db
        .update(apiKeys)
        .set({ revokedAt: new Date() })
        .where(and(eq(apiKeys.id, req.params.id), eq(apiKeys.organizationId, actor.organizationId)));
      return reply.code(204).send();
    },
  );

  // Webhooks
  app.get('/api/v1/webhooks', { schema: { tags: ['developer'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'agent:manage', actor.organizationId, actor.isDemoOrg);
    const db = requireDatabase(deps.db);
    const items = await db
      .select({
        id: webhooks.id,
        name: webhooks.name,
        targetUrl: webhooks.targetUrl,
        eventsJson: webhooks.eventsJson,
        status: webhooks.status,
        createdAt: webhooks.createdAt,
      })
      .from(webhooks)
      .where(eq(webhooks.organizationId, actor.organizationId))
      .orderBy(desc(webhooks.createdAt));
    return { items };
  });

  app.post('/api/v1/webhooks', { schema: { tags: ['developer'] } }, async (req, reply) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'agent:manage', actor.organizationId, actor.isDemoOrg);
    const body = WebhookCreateSchema.parse(req.body);
    const db = requireDatabase(deps.db);

    const secret = `whsec_${randomBytes(16).toString('hex')}`;
    const secretHash = createHash('sha256').update(secret).digest('hex');

    const [created] = await db
      .insert(webhooks)
      .values({
        organizationId: actor.organizationId,
        name: body.name,
        targetUrl: body.targetUrl,
        eventsJson: body.events,
        secretHash,
        createdBy: actor.principalId,
      })
      .returning();

    if (created) {
      await db.insert(webhookDeliveries).values({
        organizationId: actor.organizationId,
        webhookId: created.id,
        eventType: 'webhook.ping',
        status: 'simulated_ok',
        simulated: true,
        statusCode: 200,
      });
    }

    return reply.code(201).send({
      id: created?.id,
      name: created?.name,
      targetUrl: created?.targetUrl,
      events: created?.eventsJson,
      status: created?.status,
      signingSecretShownOnce: secret,
    });
  });

  app.delete<{ Params: { id: string } }>(
    '/api/v1/webhooks/:id',
    { schema: { tags: ['developer'] } },
    async (req, reply) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'agent:manage', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid webhook ID.');
      const db = requireDatabase(deps.db);
      await db
        .delete(webhooks)
        .where(and(eq(webhooks.id, req.params.id), eq(webhooks.organizationId, actor.organizationId)));
      return reply.code(204).send();
    },
  );

  // AI Agents / Service Accounts
  app.get('/api/v1/agents', { schema: { tags: ['agents'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'agent:manage', actor.organizationId, actor.isDemoOrg);
    const db = requireDatabase(deps.db);
    const items = await db
      .select({
        id: serviceAccounts.id,
        name: serviceAccounts.name,
        allowedTools: serviceAccounts.allowedTools,
        status: serviceAccounts.status,
        expiresAt: serviceAccounts.expiresAt,
        createdAt: serviceAccounts.createdAt,
      })
      .from(serviceAccounts)
      .where(eq(serviceAccounts.organizationId, actor.organizationId))
      .orderBy(desc(serviceAccounts.createdAt));
    return { items };
  });

  app.post('/api/v1/agents', { schema: { tags: ['agents'] } }, async (req, reply) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'agent:manage', actor.organizationId, actor.isDemoOrg);
    const body = ServiceAgentCreateSchema.parse(req.body);
    const db = requireDatabase(deps.db);

    const rawSecret = `agt_${randomBytes(20).toString('hex')}`;
    const clientKeyHash = createHash('sha256').update(rawSecret).digest('hex');

    const [created] = await db
      .insert(serviceAccounts)
      .values({
        organizationId: actor.organizationId,
        name: body.name,
        clientKeyHash,
        allowedTools: body.allowedTools,
        status: 'active',
      })
      .returning();

    return reply.code(201).send({
      id: created?.id,
      name: created?.name,
      allowedTools: created?.allowedTools,
      status: created?.status,
      clientKeyShownOnce: rawSecret,
    });
  });

  app.patch<{ Params: { id: string } }>(
    '/api/v1/agents/:id',
    { schema: { tags: ['agents'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'agent:manage', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid agent ID.');
      const body = ServiceAgentUpdateSchema.parse(req.body);
      const db = requireDatabase(deps.db);
      const [updated] = await db
        .update(serviceAccounts)
        .set({
          status: body.status,
          ...(body.allowedTools ? { allowedTools: body.allowedTools } : {}),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(serviceAccounts.id, req.params.id),
            eq(serviceAccounts.organizationId, actor.organizationId),
          ),
        )
        .returning();
      if (!updated) throw new ApiHttpError(404, 'NOT_FOUND', 'Agent not found.');
      return {
        id: updated.id,
        name: updated.name,
        allowedTools: updated.allowedTools,
        status: updated.status,
      };
    },
  );
}
