import { randomUUID } from 'node:crypto';
import type { ExecutionEvent } from '@meero/contracts';
import { z } from 'zod';
import type { MeeroFastifyApp } from '../app.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

const DEMO_ORG_ID = '00000000-0000-4000-8000-00000000d3a0';
const DEMO_POLICY_ID = '11111111-1111-4111-8111-111111111111';

const DemoAttachmentSchema = z
  .object({
    name: z.string().min(1).max(160),
    mimeType: z.string().min(1).max(120),
    sizeBytes: z.number().int().positive().max(10 * 1024 * 1024),
  })
  .strict();

const DemoEvaluateBodySchema = z
  .object({
    message: z.string().min(1).max(4000),
    amountMinor: z.number().int().safe().nonnegative().optional(),
    currencyCode: z
      .string()
      .length(3)
      .regex(/^[A-Z]{3}$/)
      .optional(),
    category: z.enum(['expense', 'refund', 'purchase']).optional(),
    attachments: z.array(DemoAttachmentSchema).max(5).optional(),
  })
  .strict();

function inferAmountMinor(text: string): number {
  const match = /\$\s*(\d+(?:,\d{3})*(?:\.\d{1,2})?)/.exec(text);
  if (!match) return 25_000;
  const cleaned = (match[1] ?? '250').replace(/,/g, '');
  const numeric = Number.parseFloat(cleaned);
  if (!Number.isFinite(numeric) || numeric < 0) return 25_000;
  return Math.round(numeric * 100);
}

function inferCategory(text: string): 'expense' | 'refund' | 'purchase' {
  const lower = text.toLowerCase();
  if (lower.includes('refund') || lower.includes('chargeback')) return 'refund';
  if (lower.includes('purchase') || lower.includes('vendor') || lower.includes('buy')) {
    return 'purchase';
  }
  return 'expense';
}

function formatSseMessage(event: ExecutionEvent): string {
  return `id: ${event.sequenceNo}\nevent: ${event.eventType}\ndata: ${JSON.stringify(event)}\n\n`;
}

export function registerDemoRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.post(
    '/api/v1/demo/evaluate',
    {
      schema: {
        tags: ['public', 'demo'],
        summary: 'Evaluate a fictional demo request using real Decision 2 signals and deterministic rules',
      },
    },
    async (req, reply) => {
      const rl = await deps.rateLimiter.check(`demo:${req.ip}`);
      if (!rl.allowed) {
        throw new ApiHttpError(429, 'RATE_LIMITED', 'Demo rate limit exceeded. Try again shortly.');
      }

      const parsed = DemoEvaluateBodySchema.parse(req.body);
      const runId = randomUUID();
      const requestId = randomUUID();
      const amountMinor = parsed.amountMinor ?? inferAmountMinor(parsed.message);
      const currencyCode = parsed.currencyCode ?? 'USD';
      const category = parsed.category ?? inferCategory(parsed.message);
      const attachments = parsed.attachments ?? [];

      await deps.eventHub.registerRun(runId, DEMO_ORG_ID);
      await deps.eventHub.publish({
        runId,
        eventType: 'run.started',
        status: 'in_progress',
        message: 'Received request in isolated demo workspace.',
      });

      if (attachments.length > 0) {
        await deps.eventHub.publish({
          runId,
          eventType: 'document.processed',
          status: 'completed',
          message: `Validated metadata for ${attachments.length} attached file(s).`,
        });
      }

      await deps.eventHub.publish({
        runId,
        eventType: 'evidence.verifying',
        status: 'in_progress',
        message: 'Ranking submitted evidence and checking policy requirements.',
      });

      let advisorySignals = undefined;
      let modelUsage = undefined;
      if (deps.evaluateSemanticSignals) {
        try {
          const sem = await deps.evaluateSemanticSignals(parsed.message);
          advisorySignals = sem.signals;
          modelUsage = sem.usage;
          if (sem.usage) {
            deps.metrics.recordModelUsage(sem.usage);
          }
        } catch (err: unknown) {
          req.log.warn(
            { errName: err instanceof Error ? err.name : 'UnknownError' },
            'Advisory Decisions API call degraded to deterministic path',
          );
        }
      }

      await deps.eventHub.publish({
        runId,
        eventType: 'rule.evaluating',
        status: 'in_progress',
        message: 'Evaluating active policy rules with integer minor-unit math.',
      });

      const evidenceItems = attachments.map((att) => ({
        versionId: randomUUID(),
        sourceType: 'verified_upload' as const,
        scanStatus: 'verified' as const,
        label: att.name,
        facts: {
          amountMinor,
          currencyCode,
          receiptPresent: true,
        },
      }));

      const claimsPriorApproval = /ceo|vp|manager|director/i.test(parsed.message) &&
        /approved|said ok|verbally/i.test(parsed.message);

      const claims = claimsPriorApproval
        ? [{ id: 'claim-auth-1', claimText: 'Claims prior verbal approval', claimsPriorApproval: true }]
        : [];

      const result = deps.evaluateDecision(
        {
          requestId,
          organizationId: DEMO_ORG_ID,
          category,
          actionType: category === 'refund' ? 'issue_refund' : 'reimburse_expense',
          targetResource: 'demo-resource-01',
          money: { amountMinor, currencyCode },
          requesterMessage: parsed.message,
          claims,
          evidence: evidenceItems,
          policies: [
            {
              policyVersionId: DEMO_POLICY_ID,
              policyCode: category === 'refund' ? 'POL-REF-001' : 'POL-EXP-001',
              category,
              status: 'active',
              effectiveFrom: '2026-01-01T00:00:00.000Z',
              maxAmountMinor: 50_000,
              currencyCode: 'USD',
              requiresReceipt: true,
              requiredEvidenceTypes: [],
            },
          ],
          exceptions: [],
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

      return reply.code(200).send({
        runId,
        correlationId: req.correlationId,
        isDemo: true,
        events,
        ...(advisorySignals ? { advisorySignals } : {}),
        ...(modelUsage ? { modelUsage } : {}),
        ...result,
      });
    },
  );

  app.get<{ Params: { runId: string } }>(
    '/api/v1/demo/runs/:runId/events',
    {
      schema: {
        tags: ['public', 'demo'],
        summary: 'Stream SSE events for an isolated demo run',
      },
    },
    async (req, reply) => {
      const { runId } = req.params;
      const runOrgId = await deps.eventHub.getRunOrganizationId(runId);
      if (runOrgId !== DEMO_ORG_ID) {
        throw new ApiHttpError(404, 'NOT_FOUND', 'Demo run not found.');
      }

      const rawLast = req.headers['last-event-id'];
      const lastSeq = typeof rawLast === 'string' && /^\d+$/.test(rawLast) ? Number.parseInt(rawLast, 10) : 0;

      reply.raw.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Request-Id': req.correlationId,
      });

      const missed = await deps.eventHub.listAfter(runId, lastSeq);
      for (const ev of missed) reply.raw.write(formatSseMessage(ev));

      const heartbeat = setInterval(() => reply.raw.write(': heartbeat\n\n'), 15_000);
      const unsub = deps.eventHub.subscribe(runId, (ev) => {
        if (ev.sequenceNo > lastSeq) reply.raw.write(formatSseMessage(ev));
      });
      req.raw.on('close', () => {
        clearInterval(heartbeat);
        unsub();
      });

      return reply;
    },
  );
}
