import type { ExecutionEvent } from '@meero/contracts';
import type { MeeroFastifyApp } from '../app.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

function formatSseMessage(event: ExecutionEvent): string {
  return `id: ${event.sequenceNo}\nevent: ${event.eventType}\ndata: ${JSON.stringify(event)}\n\n`;
}

export function registerRunRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get<{ Params: { runId: string } }>(
    '/api/v1/runs/:runId/events',
    {
      schema: {
        tags: ['public', 'runs'],
        summary: 'Stream real-time Server-Sent Events for an authorized agent run',
      },
    },
    async (req, reply) => {
      const actor = await authenticateRequest(req, deps);
      const { runId } = req.params;
      const runOrgId = await deps.eventHub.getRunOrganizationId(runId);
      if (!runOrgId) {
        throw new ApiHttpError(404, 'NOT_FOUND', 'Run not found.');
      }
      enforcePermission(actor, 'request:read', runOrgId, actor.isDemoOrg);

      const rawLastEventId = req.headers['last-event-id'];
      const parsedLastSeq =
        typeof rawLastEventId === 'string' && /^\d+$/.test(rawLastEventId)
          ? Number.parseInt(rawLastEventId, 10)
          : 0;

      // Fastify must not auto-complete this reply while the SSE subscription is active.
      reply.hijack();
      const origin = req.headers.origin;
      const allowedCorsHeaders =
        origin && deps.corsAllowedOrigins.includes(origin)
          ? {
              'Access-Control-Allow-Origin': origin,
              'Access-Control-Allow-Credentials': 'true',
              Vary: 'Origin',
            }
          : {};
      reply.raw.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Request-Id': req.correlationId,
        ...allowedCorsHeaders,
      });

      const missed = await deps.eventHub.listAfter(runId, parsedLastSeq);
      for (const ev of missed) {
        reply.raw.write(formatSseMessage(ev));
      }

      const heartbeat = setInterval(() => {
        reply.raw.write(': heartbeat\n\n');
      }, 15_000);

      const unsubscribe = deps.eventHub.subscribe(runId, (ev) => {
        if (ev.sequenceNo > parsedLastSeq) {
          reply.raw.write(formatSseMessage(ev));
        }
      });

      req.raw.on('close', () => {
        clearInterval(heartbeat);
        unsubscribe();
      });

      return reply;
    },
  );

  app.post<{ Params: { runId: string } }>(
    '/api/v1/runs/:runId/cancel',
    {
      schema: {
        tags: ['public', 'runs'],
        summary: 'Cancel an active authorized run',
      },
    },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      const { runId } = req.params;
      const runOrgId = await deps.eventHub.getRunOrganizationId(runId);
      if (!runOrgId) {
        throw new ApiHttpError(404, 'NOT_FOUND', 'Run not found.');
      }
      enforcePermission(actor, 'request:create', runOrgId, actor.isDemoOrg);

      const cancelled = await deps.eventHub.cancelRun(runId);
      return { runId, cancelled };
    },
  );
}
