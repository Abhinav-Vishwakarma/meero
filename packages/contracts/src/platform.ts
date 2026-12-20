import { z } from 'zod';
import { CurrencyCodeSchema, UuidSchema } from './common.js';
import { DecisionOutcomeSchema } from './decisions.js';
import { RoleKeySchema } from './permissions.js';

export const DocumentCategorySchema = z.enum([
  'company_policy',
  'employee_handbook',
  'refund_policy',
  'expense_policy',
  'financial_approval',
  'procurement_policy',
  'hr_policy',
  'security_policy',
  'sop',
  'exception_register',
  'transaction_record',
  'supporting_evidence',
  'other',
]);

export const DocumentStatusSchema = z.enum([
  'uploaded',
  'processing',
  'pending_review',
  'approved',
  'failed',
  'archived',
]);

export const PolicyStatusSchema = z.enum(['draft', 'in_review', 'active', 'retired', 'archived']);

export const RequestStatusSchema = z.enum([
  'draft',
  'submitted',
  'evaluating',
  'approved',
  'rejected',
  'request_info',
  'escalated',
  'withdrawn',
]);

export const ApprovalStatusSchema = z.enum([
  'pending',
  'approved',
  'rejected',
  'request_info',
  'escalated',
]);

export const ExceptionStatusSchema = z.enum([
  'pending',
  'active',
  'expired',
  'revoked',
  'rejected',
]);

export const WorkflowStatusSchema = z.enum(['draft', 'active', 'archived']);

export const OrgCreateSchema = z
  .object({
    name: z.string().min(2).max(120),
    slug: z
      .string()
      .min(2)
      .max(64)
      .regex(/^[a-z0-9-]+$/),
    description: z.string().max(600).optional(),
    industry: z.string().max(80).optional(),
    country: z.string().max(80).optional(),
    currencyCode: CurrencyCodeSchema.default('USD'),
    timezone: z.string().max(64).default('UTC'),
  })
  .strict();

export const OrgUpdateSchema = z
  .object({
    name: z.string().min(2).max(120).optional(),
    description: z.string().max(600).optional(),
    industry: z.string().max(80).optional(),
    country: z.string().max(80).optional(),
    currencyCode: CurrencyCodeSchema.optional(),
    timezone: z.string().max(64).optional(),
    riskThreshold: z.enum(['low', 'medium', 'high']).optional(),
    autoEscalateUnverified: z.boolean().optional(),
    retentionDays: z.number().int().min(30).max(3650).optional(),
    onboardingCompleted: z.boolean().optional(),
  })
  .strict();

export const DepartmentCreateSchema = z
  .object({
    name: z.string().min(2).max(80),
    slug: z
      .string()
      .min(2)
      .max(64)
      .regex(/^[a-z0-9-]+$/)
      .optional(),
  })
  .strict();

export const InvitationCreateSchema = z
  .object({
    email: z.string().email().max(180),
    roleKey: RoleKeySchema.exclude(['platform_super_admin', 'service_account']),
    departmentId: UuidSchema.optional(),
  })
  .strict();

export const MemberRoleUpdateSchema = z
  .object({
    roleKey: RoleKeySchema.exclude(['platform_super_admin', 'service_account']),
    approvalLimitMinor: z.number().int().nonnegative().max(1_000_000_000).nullable().optional(),
    currencyCode: CurrencyCodeSchema.optional(),
  })
  .strict();

export const PolicyRuleConfigSchema = z
  .object({
    maxAutoApproveMinor: z.number().int().nonnegative().max(1_000_000_000).default(50_000),
    currencyCode: CurrencyCodeSchema.default('USD'),
    requiresReceipt: z.boolean().default(true),
    requiredEvidenceTypes: z.array(z.string().max(64)).max(12).default([]),
    allowedDepartments: z.array(z.string().max(80)).max(20).optional(),
    escalateAboveMinor: z.number().int().nonnegative().max(1_000_000_000).optional(),
    allowExceptions: z.boolean().default(true),
    notes: z.string().max(500).optional(),
  })
  .strict();

export const PolicyCreateSchema = z
  .object({
    code: z
      .string()
      .min(3)
      .max(40)
      .regex(/^[A-Z0-9-]+$/),
    title: z.string().min(3).max(160),
    category: z.string().min(2).max(64),
    departmentId: UuidSchema.optional(),
    contentMarkdown: z.string().min(10).max(50_000),
    rules: PolicyRuleConfigSchema.default({}),
    sourceDocumentId: UuidSchema.optional(),
  })
  .strict();

export const PolicyUpdateSchema = z
  .object({
    title: z.string().min(3).max(160).optional(),
    category: z.string().min(2).max(64).optional(),
    contentMarkdown: z.string().min(1).max(50_000).optional(),
    rules: PolicyRuleConfigSchema.optional(),
  })
  .strict();

export const PolicyTestSchema = z
  .object({
    amountMinor: z.number().int().nonnegative(),
    currencyCode: CurrencyCodeSchema.default('USD'),
    hasReceipt: z.boolean().default(false),
    claimsPriorApproval: z.boolean().default(false),
    message: z.string().min(1).max(2000).default('Policy test case'),
  })
  .strict();

export const PolicyDraftGenerateSchema = z
  .object({
    title: z.string().min(3).max(160),
    category: z.string().min(2).max(64),
    sourceText: z.string().min(10).max(12_000),
  })
  .strict();

export const EvidenceManualCreateSchema = z
  .object({
    label: z.string().min(2).max(160),
    sourceType: z.enum([
      'user_claim',
      'uploaded_unverified',
      'verified_upload',
      'internal_record',
      'authoritative_system',
    ]),
    summary: z.string().min(2).max(4000),
    amountMinor: z.number().int().nonnegative().optional(),
    currencyCode: CurrencyCodeSchema.optional(),
    receiptPresent: z.boolean().optional(),
    departmentId: UuidSchema.optional(),
    metadata: z.record(z.unknown()).optional(),
  })
  .strict();

export const EvidenceVerifySchema = z
  .object({
    notes: z.string().max(1000).optional(),
    authorityLevel: z.number().int().min(1).max(100).optional(),
  })
  .strict();

/** Unverified claims derived from an uploaded attachment. They never confer verification. */
export const AttachmentAnalysisSchema = z
  .object({
    extractionStatus: z.enum(['extracted_unverified', 'unsupported', 'failed']),
    extractedText: z.string().max(100_000),
    amountMinor: z.number().int().nonnegative().optional(),
    currencyCode: CurrencyCodeSchema.optional(),
    purchaseDate: z.string().date().optional(),
    transactionId: z.string().min(1).max(160).optional(),
    subjectIdentity: z.string().min(1).max(160).optional(),
    claimedAuthorization: z.boolean().optional(),
  })
  .strict();

export const ConversationCreateSchema = z
  .object({
    title: z.string().min(1).max(160).optional(),
  })
  .strict();

export const ConversationMessageCreateSchema = z
  .object({
    content: z.string().min(1).max(4000),
    amountMinor: z.number().int().nonnegative().optional(),
    currencyCode: CurrencyCodeSchema.optional(),
    category: z.enum(['expense', 'refund', 'purchase', 'access', 'payment_verification']).optional(),
    evidenceItemIds: z.array(UuidSchema).max(10).optional(),
    requestId: UuidSchema.optional(),
    missingInfoResponse: z.record(z.unknown()).optional(),
  })
  .strict();

export const RequestCreateSchema = z
  .object({
    title: z.string().min(3).max(160),
    description: z.string().min(3).max(4000),
    category: z.enum(['expense', 'refund', 'purchase', 'access', 'payment_verification']),
    amountMinor: z.number().int().nonnegative().default(0),
    currencyCode: CurrencyCodeSchema.default('USD'),
    targetResource: z.string().min(1).max(120).default('general-request'),
    evidenceItemIds: z.array(UuidSchema).max(10).default([]),
    submitImmediately: z.boolean().default(true),
  })
  .strict();

export const RequestResubmitSchema = z
  .object({
    message: z.string().min(1).max(2000),
    amountMinor: z.number().int().nonnegative().optional(),
    currencyCode: CurrencyCodeSchema.optional(),
    evidenceItemIds: z.array(UuidSchema).max(10).optional(),
    additionalInfo: z.record(z.unknown()).optional(),
  })
  .strict();

export const ApprovalActionSchema = z
  .object({
    action: z.enum(['approve', 'reject', 'request_info', 'escalate']),
    notes: z.string().max(1500).optional(),
  })
  .strict();

export const ExceptionCreateSchema = z
  .object({
    policyId: UuidSchema,
    beneficiaryScope: z.enum(['org', 'department', 'user']).default('user'),
    beneficiaryLabel: z.string().min(2).max(160),
    justification: z.string().min(5).max(2000),
    maxAmountMinor: z.number().int().nonnegative().optional(),
    currencyCode: CurrencyCodeSchema.default('USD'),
    validFrom: z.string().datetime(),
    validTo: z.string().datetime(),
    evidenceVersionId: UuidSchema.optional(),
  })
  .strict();

export const WorkflowCreateSchema = z
  .object({
    name: z.string().min(3).max(120),
    description: z.string().max(600).default(''),
    triggerType: z.enum(['request_submitted', 'high_risk_detected', 'evidence_uploaded', 'manual']),
    nodes: z.array(z.record(z.unknown())).max(40).default([]),
    edges: z.array(z.record(z.unknown())).max(80).default([]),
  })
  .strict();

export const WorkflowUpdateSchema = WorkflowCreateSchema.partial();

export const SimulationRunSchema = z
  .object({
    scenarioId: z.string().max(80).optional(),
    category: z.enum(['expense', 'refund', 'purchase']).default('expense'),
    amountMinor: z.number().int().nonnegative(),
    currencyCode: CurrencyCodeSchema.default('USD'),
    policyMaxMinor: z.number().int().nonnegative().default(50_000),
    requiresReceipt: z.boolean().default(true),
    baselineMessage: z.string().min(1).max(2000),
    variantMessage: z.string().min(1).max(2000).optional(),
    baselineHasReceipt: z.boolean().default(false),
    variantHasReceipt: z.boolean().default(true),
    baselineHasException: z.boolean().default(false),
    variantHasException: z.boolean().default(false),
    baselineConflict: z.boolean().default(false),
    variantConflict: z.boolean().default(false),
    maxDaysSinceTransaction: z.number().int().positive().max(3650).optional(),
    baselineTransactionDate: z.string().datetime().optional(),
    variantTransactionDate: z.string().datetime().optional(),
    baselineRegisterStatus: z.enum(['available', 'unavailable', 'conflicting']).optional(),
    variantRegisterStatus: z.enum(['available', 'unavailable', 'conflicting']).optional(),
    requireVendorBankMatch: z.boolean().optional(),
    baselineVendorBankVerified: z.boolean().optional(),
    variantVendorBankVerified: z.boolean().optional(),
  })
  .strict();

export const ApiKeyCreateSchema = z
  .object({
    name: z.string().min(2).max(100),
    scopes: z.array(z.string().min(2).max(64)).min(1).max(20),
    expiresInDays: z.number().int().min(1).max(365).default(90),
  })
  .strict();

export const WebhookCreateSchema = z
  .object({
    name: z.string().min(2).max(100),
    targetUrl: z.string().url().max(300),
    events: z.array(z.string().min(2).max(64)).min(1).max(20),
  })
  .strict();

export const ServiceAgentCreateSchema = z
  .object({
    name: z.string().min(2).max(100),
    allowedTools: z.array(z.string().min(2).max(64)).max(20).default([]),
  })
  .strict();

export const ServiceAgentUpdateSchema = z
  .object({
    status: z.enum(['active', 'disabled', 'revoked']),
    allowedTools: z.array(z.string().min(2).max(64)).max(20).optional(),
  })
  .strict();

export type DocumentCategory = z.infer<typeof DocumentCategorySchema>;
export type DocumentStatus = z.infer<typeof DocumentStatusSchema>;
export type PolicyStatus = z.infer<typeof PolicyStatusSchema>;
export type RequestStatus = z.infer<typeof RequestStatusSchema>;
export type ApprovalStatus = z.infer<typeof ApprovalStatusSchema>;
export type ExceptionStatus = z.infer<typeof ExceptionStatusSchema>;
export type WorkflowStatus = z.infer<typeof WorkflowStatusSchema>;
export type DecisionOutcomeType = z.infer<typeof DecisionOutcomeSchema>;
export type AttachmentAnalysis = z.infer<typeof AttachmentAnalysisSchema>;
