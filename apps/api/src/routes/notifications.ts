import { and, desc, eq, isNull, notifications } from '@meero/database';
import type { MeeroFastifyApp } from '../app.js';
import { isUuid, requireDatabase } from '../lib/audit.js';
import { authenticateRequest } from '../plugins/auth.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

export function registerNotificationRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get('/api/v1/notifications', { schema: { tags: ['notifications'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    const db = requireDatabase(deps.db);
    const items = await db
      .select()
      .from(notifications)
      .where(eq(notifications.organizationId, actor.organizationId))
      .orderBy(desc(notifications.createdAt))
      .limit(100);
    return { items, unreadCount: items.filter((n) => !n.readAt).length };
  });

  app.post<{ Params: { id: string } }>(
    '/api/v1/notifications/:id/read',
    { schema: { tags: ['notifications'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid notification ID.');
      const db = requireDatabase(deps.db);
      const [updated] = await db
        .update(notifications)
        .set({ readAt: new Date() })
        .where(
          and(
            eq(notifications.id, req.params.id),
            eq(notifications.organizationId, actor.organizationId),
          ),
        )
        .returning();
      return updated ?? { ok: true };
    },
  );

  app.post('/api/v1/notifications/read-all', { schema: { tags: ['notifications'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    const db = requireDatabase(deps.db);
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(notifications.organizationId, actor.organizationId),
          isNull(notifications.readAt),
        ),
      );
    return { ok: true };
  });
}
