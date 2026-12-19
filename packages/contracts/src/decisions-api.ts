import { z } from 'zod';

export const ProbabilitySchema = z.number().min(0).max(1);

export const NoulQuestionSchema = z
  .object({
    type: z.literal('noul'),
    id: z.string().min(1).max(100),
    prompt: z.string().min(1).max(1000),
  })
  .strict();

export const ChoiceQuestionSchema = z
  .object({
    type: z.literal('choice'),
    id: z.string().min(1).max(100),
    prompt: z.string().min(1).max(1000),
    options: z
      .array(z.string().min(1).max(120))
      .min(2)
      .max(255)
      .refine((opts) => new Set(opts).size === opts.length, {
        message: 'Choice options must be unique.',
      }),
  })
  .strict();

export const ScoreQuestionSchema = z
  .object({
    type: z.literal('score'),
    id: z.string().min(1).max(100),
    prompt: z.string().min(1).max(1000),
    levels: z.array(z.string().min(1).max(120)).min(2).max(255),
  })
  .strict();

export const DecisionQuestionSchema = z.discriminatedUnion('type', [
  NoulQuestionSchema,
  ChoiceQuestionSchema,
  ScoreQuestionSchema,
]);

export const NoulAnswerSchema = z
  .object({
    type: z.literal('noul'),
    id: z.string().min(1).max(100),
    probability: ProbabilitySchema,
    confidence: ProbabilitySchema,
  })
  .strict();

export const ChoiceAnswerSchema = z
  .object({
    type: z.literal('choice'),
    id: z.string().min(1).max(100),
    selectedOption: z.string().min(1).max(120),
    probabilities: z.record(z.string(), ProbabilitySchema),
    confidence: ProbabilitySchema,
  })
  .strict();

export const ScoreAnswerSchema = z
  .object({
    type: z.literal('score'),
    id: z.string().min(1).max(100),
    expectedScore: z.number().finite().nonnegative(),
    probabilities: z.array(ProbabilitySchema).min(2).max(255),
    legend: z.array(z.string().min(1).max(120)).min(2).max(255),
    confidence: ProbabilitySchema,
  })
  .strict();

export const DecisionAnswerSchema = z.discriminatedUnion('type', [
  NoulAnswerSchema,
  ChoiceAnswerSchema,
  ScoreAnswerSchema,
]);

export const DecisionsBatchRequestSchema = z
  .object({
    context: z.string().min(1).max(100_000),
    questions: z.array(DecisionQuestionSchema).min(1).max(1000),
    timeoutMs: z.number().int().min(500).max(60_000).optional(),
  })
  .strict();

/**
 * Advisory signals produced by Gemini Decision 2.
 * NEVER treated as verified facts, permissions, or overrides to policy violations.
 */
export const AdvisoryDecisionSignalsSchema = z
  .object({
    modelName: z.string().min(1).max(100),
    deceptionIndicatorProbability: ProbabilitySchema.optional(),
    deceptionConfidence: ProbabilitySchema.optional(),
    urgencyToneProbability: ProbabilitySchema.optional(),
    unverifiedAuthorityProbability: ProbabilitySchema.optional(),
    semanticRiskScore: z.number().finite().nonnegative().optional(),
    semanticRiskConfidence: ProbabilitySchema.optional(),
    claimClassification: z.string().max(120).optional(),
    uncertaintyFlag: z.boolean().default(false),
    degradedFallback: z.boolean().default(false),
    thresholds: z
      .object({
        minConfidence: ProbabilitySchema,
        deceptionEscalateThreshold: ProbabilitySchema,
      })
      .strict(),
  })
  .strict();

export type NoulQuestion = z.infer<typeof NoulQuestionSchema>;
export type ChoiceQuestion = z.infer<typeof ChoiceQuestionSchema>;
export type ScoreQuestion = z.infer<typeof ScoreQuestionSchema>;
export type DecisionQuestion = z.infer<typeof DecisionQuestionSchema>;
export type NoulAnswer = z.infer<typeof NoulAnswerSchema>;
export type ChoiceAnswer = z.infer<typeof ChoiceAnswerSchema>;
export type ScoreAnswer = z.infer<typeof ScoreAnswerSchema>;
export type DecisionAnswer = z.infer<typeof DecisionAnswerSchema>;
export type DecisionsBatchRequest = z.infer<typeof DecisionsBatchRequestSchema>;
export type AdvisoryDecisionSignals = z.infer<typeof AdvisoryDecisionSignalsSchema>;
