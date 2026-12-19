import { z } from 'zod';
import { CorrelationIdSchema } from './common.js';

export const ErrorCodeSchema = z.enum([
  'VALIDATION_ERROR',
  'INVALID_QUERY',
  'UNSUPPORTED_FILE_TYPE',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'TENANT_MISMATCH',
  'SELF_APPROVAL_DENIED',
  'NOT_FOUND',
  'POLICY_CONFLICT',
  'APPROVAL_EXPIRED',
  'MISSING_EVIDENCE',
  'IDEMPOTENCY_CONFLICT',
  'RATE_LIMITED',
  'DATABASE_ERROR',
  'STORAGE_ERROR',
  'CACHE_UNAVAILABLE',
  'AI_RATE_LIMITED',
  'AI_TIMEOUT',
  'AI_INVALID_OUTPUT',
  'AI_BUDGET_EXCEEDED',
  'INTERNAL_ERROR',
]);

export const ErrorDetailSchema = z
  .object({
    path: z.string().max(256),
    message: z.string().max(512),
  })
  .strict();

export const ErrorEnvelopeSchema = z
  .object({
    error: z
      .object({
        code: ErrorCodeSchema,
        message: z.string().min(1).max(1000),
        correlationId: CorrelationIdSchema,
        details: z.array(ErrorDetailSchema).max(50).optional(),
      })
      .strict(),
  })
  .strict();

export type ErrorCode = z.infer<typeof ErrorCodeSchema>;
export type ErrorEnvelope = z.infer<typeof ErrorEnvelopeSchema>;
