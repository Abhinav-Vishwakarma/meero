import { z } from 'zod';
import { IsoTimestampSchema, UuidSchema } from './common.js';

export const ExecutionEventTypeSchema = z.enum([
  'run.started',
  'request.parsing',
  'document.uploaded',
  'document.reading',
  'document.processed',
  'policy.retrieving',
  'policy.resolved',
  'evidence.retrieving',
  'evidence.verifying',
  'rule.evaluating',
  'conflict.detected',
  'information.required',
  'approval.required',
  'decision.validating',
  'decision.completed',
  'run.cancelled',
  'run.failed',
]);

export const ExecutionEventStatusSchema = z.enum([
  'pending',
  'in_progress',
  'completed',
  'warning',
  'failed',
  'cancelled',
]);

export const ExecutionProgressSchema = z
  .object({
    current: z.number().int().nonnegative(),
    total: z.number().int().positive(),
    percent: z.number().min(0).max(100),
  })
  .strict();

export const AuthorizedResourceRefSchema = z
  .object({
    type: z.enum(['policy', 'evidence', 'decision', 'approval', 'simulation']),
    id: UuidSchema,
    label: z.string().min(1).max(160),
  })
  .strict();

export const ExecutionEventSchema = z
  .object({
    eventId: UuidSchema,
    runId: UuidSchema,
    sequenceNo: z.number().int().positive(),
    eventType: ExecutionEventTypeSchema,
    timestamp: IsoTimestampSchema,
    status: ExecutionEventStatusSchema,
    message: z.string().min(1).max(500),
    progress: ExecutionProgressSchema.optional(),
    resourceRefs: z.array(AuthorizedResourceRefSchema).max(20).optional(),
  })
  .strict();

export type ExecutionEventType = z.infer<typeof ExecutionEventTypeSchema>;
export type ExecutionEventStatus = z.infer<typeof ExecutionEventStatusSchema>;
export type ExecutionEvent = z.infer<typeof ExecutionEventSchema>;
