import { auditEvents, desc, eq } from '@meero/database';
import type { MeeroFastifyApp } from '../app.js';
import { requireDatabase } from '../lib/audit.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import type { AppDependencies } from '../types.js';

export function registerAuditRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get<{ Querystring: { action?: string; resourceType?: string; format?: string } }>(
    '/api/v1/audit',
    { schema: { tags: ['audit'] } },
    async (req, reply) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'audit:read', actor.organizationId, actor.isDemoOrg);
      const db = requireDatabase(deps.db);

      const rows = await db
        .select()
        .from(auditEvents)
        .where(eq(auditEvents.organizationId, actor.organizationId))
        .orderBy(desc(auditEvents.createdAt))
        .limit(200);

      const filtered = rows
        .filter((r) =>
          req.query.action ? r.action.toLowerCase().includes(req.query.action.toLowerCase()) : true,
        )
        .filter((r) =>
          req.query.resourceType ? r.resourceType === req.query.resourceType : true,
        );

      if (req.query.format === 'csv') {
        const header = 'timestamp,action,resourceType,resourceId,outcome,correlationId\n';
        const body = filtered
          .map(
            (r) =>
              `${r.createdAt.toISOString()},"${r.action}","${r.resourceType}","${r.resourceId}","${r.outcome}","${r.correlationId}"`,
          )
          .join('\n');
        return reply
          .header('Content-Type', 'text/csv; charset=utf-8')
          .header('Content-Disposition', 'attachment; filename="meero-audit-export.csv"')
          .send(header + body);
      }

      return { items: filtered };
    },
  );
}
