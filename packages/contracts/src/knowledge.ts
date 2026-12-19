import { z } from 'zod';
import { UuidSchema } from './common.js';

export const AssistantIntentSchema = z.enum([
  'KNOWLEDGE_QUERY',
  'POLICY_QUERY',
  'DECISION_REQUEST',
  'REQUEST_STATUS',
  'FOLLOW_UP',
  'DOCUMENT_SUMMARY',
  'POLICY_COMPARISON',
  'GENERAL_CONVERSATION',
  'CLARIFICATION_REQUIRED',
]);

export const AssistantResponseTypeSchema = z.enum([
  'knowledge_answer',
  'policy_answer',
  'decision_evaluation',
  'request_status',
  'document_summary',
  'policy_comparison',
  'general_reply',
  'clarification_needed',
  'missing_information',
  'conflicting_information',
]);

export const KnowledgeSourceTypeSchema = z.enum(['document', 'policy']);
export const KnowledgeMatchTypeSchema = z.enum(['semantic', 'keyword', 'hybrid']);
export const IndexingStatusSchema = z.enum(['pending', 'indexing', 'indexed', 'failed']);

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
    approvalStatus: z.string().max(40).optional(),
    isHistorical: z.boolean().optional(),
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

export const KnowledgeRetrievalModeSchema = z.enum([
  'qdrant_hybrid',
  'qdrant_semantic',
  'postgres_keyword',
  'none',
]);

export type AssistantIntent = z.infer<typeof AssistantIntentSchema>;
export type AssistantResponseType = z.infer<typeof AssistantResponseTypeSchema>;
export type KnowledgeSourceType = z.infer<typeof KnowledgeSourceTypeSchema>;
export type KnowledgeMatchType = z.infer<typeof KnowledgeMatchTypeSchema>;
export type IndexingStatus = z.infer<typeof IndexingStatusSchema>;
export type KnowledgeCitation = z.infer<typeof KnowledgeCitationSchema>;
export type KnowledgeConflict = z.infer<typeof KnowledgeConflictSchema>;
export type KnowledgeRetrievalMode = z.infer<typeof KnowledgeRetrievalModeSchema>;
