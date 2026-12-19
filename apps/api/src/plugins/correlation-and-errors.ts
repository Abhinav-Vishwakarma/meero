import { randomUUID } from 'node:crypto';
import type { ErrorCode, ErrorEnvelope } from '@meero/contracts';
import { AuthenticationError } from '@meero/identity';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { MetricsCollector } from '@meero/observability';
import { ZodError } from 'zod';

declare module 'fastify' {
  interface FastifyRequest {
    correlationId: string;
    startedAtMs: number;
  }
}

export class ApiHttpError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'ApiHttpError';
  }
}

export function sendErrorEnvelope(
  reply: FastifyReply,
  req: FastifyRequest,
  statusCode: number,
  code: ErrorCode,
  message: string,
  details?: Array<{ path: string; message: string }>,
): FastifyReply {
  const payload: ErrorEnvelope = {
    error: {
      code,
      message,
      correlationId: req.correlationId || randomUUID(),
      ...(details && details.length > 0 ? { details } : {}),
    },
  };
  return reply.code(statusCode).send(payload);
}

import type { MeeroFastifyApp } from '../app.js';

export function registerCorrelationAndErrors(
  app: MeeroFastifyApp,
  metrics: MetricsCollector,
): void {
  app.addHook('onRequest', async (req, reply) => {
    const incoming = req.headers['x-request-id'];
    const validIncoming =
      typeof incoming === 'string' && /^[A-Za-z0-9._-]{8,128}$/.test(incoming);
    req.correlationId = validIncoming ? incoming : `req_${randomUUID()}`;
    req.startedAtMs = Date.now();
    void reply.header('x-request-id', req.correlationId);
  });

  app.addHook('onResponse', async (req, reply) => {
    const route = req.routeOptions.url ?? req.url;
    metrics.recordRequest(route, reply.statusCode, Date.now() - req.startedAtMs);
  });

  app.setErrorHandler((err: unknown, req, reply) => {
    if (err instanceof ApiHttpError) {
      return sendErrorEnvelope(reply, req, err.statusCode, err.code, err.message);
    }

    if (err instanceof AuthenticationError) {
      return sendErrorEnvelope(reply, req, 401, 'UNAUTHENTICATED', err.message);
    }

    if (err instanceof ZodError) {
      const details = err.issues.map((issue) => ({
        path: issue.path.join('.') || '(root)',
        message: issue.message,
      }));
      return sendErrorEnvelope(
        reply,
        req,
        400,
        'VALIDATION_ERROR',
        'Request validation failed.',
        details,
      );
    }

    const fastifyErr = err as { statusCode?: unknown; validation?: unknown };
    if (fastifyErr.validation) {
      return sendErrorEnvelope(reply, req, 400, 'VALIDATION_ERROR', 'Request validation failed.');
    }

    req.log.error(
      { correlationId: req.correlationId, errName: err instanceof Error ? err.name : 'Unknown' },
      'Unhandled API error',
    );
    return sendErrorEnvelope(
      reply,
      req,
      500,
      'INTERNAL_ERROR',
      'An unexpected error occurred.',
    );
  });
}
