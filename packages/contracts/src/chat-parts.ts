import { z } from 'zod';

/**
 * Typed interactive chat message parts persisted inside messages.partsJson.
 * Strictly validated via Zod so AI output can never inject arbitrary HTML or executable code.
 */
export const ChatPartKindSchema = z.enum([
  'text',
  'attachment',
  'structured_form',
  'record_selector',
  'record_detail',
  'data_table',
  'import_preview',
  'policy_draft',
  'policy_diff',
  'decision_result',
  'evidence_citation',
  'approval_request',
  'missing_info',
  'operation_progress',
  'status_result',
  'download_file',
]);

export const PolicyDiffEntrySchema = z
  .object({
    field: z.string().min(1).max(120),
    label: z.string().min(1).max(160),
    before: z.string().max(500),
    after: z.string().max(500),
  })
  .strict();

export const TypedChatPartSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('text'), text: z.string() }),
  z.object({
    kind: z.literal('attachment'),
    evidenceId: z.string(),
    name: z.string(),
    mimeType: z.string().optional(),
    status: z.string(),
  }),
  z.object({
    kind: z.literal('structured_form'),
    command: z.string(),
    title: z.string(),
    submitted: z.boolean().default(false),
    values: z.record(z.string(), z.unknown()).default({}),
  }),
  z.object({
    kind: z.literal('record_selector'),
    recordType: z.string(),
    selectedExternalId: z.string().optional(),
    selectedLabel: z.string().optional(),
  }),
  z.object({
    kind: z.literal('record_detail'),
    recordType: z.string(),
    externalId: z.string(),
    version: z.number().int().positive(),
    verificationStatus: z.string(),
    data: z.record(z.string(), z.unknown()),
  }),
  z.object({
    kind: z.literal('data_table'),
    title: z.string(),
    columns: z.array(z.string()),
    rows: z.array(z.record(z.string(), z.unknown())),
  }),
  z.object({
    kind: z.literal('import_preview'),
    recordType: z.string(),
    totalRows: z.number().int().nonnegative(),
    newCount: z.number().int().nonnegative(),
    updateCount: z.number().int().nonnegative(),
    invalidCount: z.number().int().nonnegative(),
    committed: z.boolean().default(false),
  }),
  z.object({
    kind: z.literal('policy_draft'),
    policyId: z.string().optional(),
    title: z.string(),
    code: z.string().optional(),
    category: z.string(),
    markdown: z.string(),
    rules: z.record(z.string(), z.unknown()),
    warnings: z.array(z.string()).default([]),
    published: z.boolean().default(false),
  }),
  z.object({
    kind: z.literal('policy_diff'),
    policyId: z.string(),
    policyCode: z.string(),
    title: z.string(),
    changes: z.array(PolicyDiffEntrySchema),
    proposedRules: z.record(z.string(), z.unknown()),
    proposedMarkdown: z.string(),
    published: z.boolean().default(false),
  }),
  z.object({
    kind: z.literal('decision_result'),
    caseId: z.string(),
    decision: z.enum(['approve', 'reject', 'request_info', 'escalate']),
    reasonCode: z.string(),
    explanation: z.string(),
    evidenceIds: z.array(z.string()),
    missingFields: z.array(z.string()).default([]),
    simulated: z.literal(true).default(true),
  }),
  z.object({
    kind: z.literal('evidence_citation'),
    documentTitle: z.string(),
    sectionTitle: z.string().optional(),
    pageNumber: z.number().int().optional(),
    snippet: z.string(),
  }),
  z.object({
    kind: z.literal('approval_request'),
    approvalId: z.string(),
    status: z.string(),
    reason: z.string(),
  }),
  z.object({
    kind: z.literal('missing_info'),
    requestId: z.string().optional(),
    missingFields: z.array(z.string()),
    prompt: z.string(),
  }),
  z.object({
    kind: z.literal('operation_progress'),
    label: z.string(),
    status: z.enum(['pending', 'in_progress', 'completed', 'failed']),
  }),
  z.object({
    kind: z.literal('status_result'),
    ok: z.boolean(),
    title: z.string(),
    detail: z.string(),
  }),
  z.object({
    kind: z.literal('download_file'),
    filename: z.string(),
    mimeType: z.string(),
    url: z.string().optional(),
  }),
]);

export type ChatPartKind = z.infer<typeof ChatPartKindSchema>;
export type PolicyDiffEntry = z.infer<typeof PolicyDiffEntrySchema>;
export type TypedChatPart = z.infer<typeof TypedChatPartSchema>;
