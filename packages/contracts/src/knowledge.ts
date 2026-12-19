import { z } from 'zod';
import { UuidSchema } from './common.js';

export const AssistantIntentSchema = z.enum([
  'knowledge_qa',
  'decision_evaluation',
  'follow_up',
  'general_conversation',
]);

export const AssistantResponseTypeSchema = z.enum([
  'knowledge_answer',
  'decision_evaluation',
  'general_reply',
  'missing_information',
  'conflicting_information',
]);

export const KnowledgeSourceTypeSchema = z.enum(['document', 'policy']);

export const KnowledgeMatchTypeSchema = z.enum(['semantic', 'keyword', 'hybrid']);

export const KnowledgeCitationSchema = z
  .object({
    chunkId: UuidSchema,
    sourceType: KnowledgeSourceTypeSchema,
    sourceId: UuidSchema,
    versionId: UuidSchema,
    versionNumber: z.number().int().positive(),
    title: z.string().min(1).max(200),
    category: z.string().min(1).max(80).optional(),
    sectionHeading: z.string().max(200).optional(),
    pageNumber: z.number().int().positive().optional(),
    snippet: z.string().min(1).max(1200),
    score: z.number().nonnegative(),
    matchType: KnowledgeMatchTypeSchema,
  })
  .strict();

export const KnowledgeConflictSchema = z
  .object({
    summary: z.string().min(1).max(600),
    citations: z.array(KnowledgeCitationSchema).max(10),
  })
  .strict();

export const KnowledgeRetrievalModeSchema = z.enum(['hybrid', 'keyword_only', 'none']);

export type AssistantIntent = z.infer<typeof AssistantIntentSchema>;
export type AssistantResponseType = z.infer<typeof AssistantResponseTypeSchema>;
export type KnowledgeSourceType = z.infer<typeof KnowledgeSourceTypeSchema>;
export type KnowledgeMatchType = z.infer<typeof KnowledgeMatchTypeSchema>;
export type KnowledgeCitation = z.infer<typeof KnowledgeCitationSchema>;
export type KnowledgeConflict = z.infer<typeof KnowledgeConflictSchema>;
export type KnowledgeRetrievalMode = z.infer<typeof KnowledgeRetrievalModeSchema>;
