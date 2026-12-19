import { z } from 'zod';
import { IsoTimestampSchema, UuidSchema } from './common.js';

export const DecisionOutcomeSchema = z.enum([
  'approve',
  'reject',
  'request_info',
  'escalate',
]);

export const DecisionRecordSchema = z
  .object({
    id: UuidSchema,
    organizationId: UuidSchema,
    runId: UuidSchema,
    decision: DecisionOutcomeSchema,
    reasonSummary: z.string().min(1).max(2000),
    policyVersionIds: z.array(UuidSchema).max(100),
    evidenceVersionIds: z.array(UuidSchema).max(200),
    isFinal: z.boolean(),
    decidedAt: IsoTimestampSchema,
    decidedByType: z.enum(['system', 'human']),
    decidedById: UuidSchema.optional(),
  })
  .strict();

export type DecisionOutcome = z.infer<typeof DecisionOutcomeSchema>;
export type DecisionRecord = z.infer<typeof DecisionRecordSchema>;
