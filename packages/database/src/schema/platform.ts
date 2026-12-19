import {
  bigint,
  boolean,
  char,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { departments, organizations, users } from './identity.js';
import { evidenceVersions, policies } from './governance.js';

export const invitations = pgTable(
  'invitations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    email: text('email').notNull(),
    roleKey: text('role_key').notNull(),
    departmentId: uuid('department_id').references(() => departments.id, { onDelete: 'set null' }),
    tokenHash: text('token_hash').notNull().unique(),
    status: text('status').notNull().default('pending'),
    invitedBy: uuid('invited_by').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('invitations_org_status_idx').on(table.organizationId, table.status)],
);

export const companyDocuments = pgTable(
  'company_documents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    departmentId: uuid('department_id').references(() => departments.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    category: text('category').notNull().default('company_policy'),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    status: text('status').notNull().default('uploaded'),
    currentVersionId: uuid('current_version_id'),
    uploadedBy: uuid('uploaded_by').notNull(),
    reviewedBy: uuid('reviewed_by'),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('company_documents_org_status_idx').on(table.organizationId, table.status),
    index('company_documents_org_category_idx').on(table.organizationId, table.category),
  ],
);

export const documentVersions = pgTable(
  'document_versions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    documentId: uuid('document_id')
      .notNull()
      .references(() => companyDocuments.id, { onDelete: 'restrict' }),
    versionNumber: integer('version_number').notNull(),
    objectKey: text('object_key').notNull(),
    storageDriver: text('storage_driver').notNull().default('blomp'),
    originalFilename: text('original_filename').notNull(),
    mimeType: text('mime_type').notNull(),
    byteSize: bigint('byte_size', { mode: 'number' }).notNull(),
    sha256Hash: text('sha256_hash').notNull(),
    scanStatus: text('scan_status').notNull().default('verified'),
    extractedText: text('extracted_text').notNull().default(''),
    extractedFactsJson: jsonb('extracted_facts_json')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    processingError: text('processing_error'),
    uploadedBy: uuid('uploaded_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('document_versions_doc_num_idx').on(table.documentId, table.versionNumber),
    index('document_versions_org_idx').on(table.organizationId),
  ],
);

export const conversations = pgTable(
  'conversations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    userId: uuid('user_id').notNull(),
    title: text('title').notNull(),
    pinned: boolean('pinned').notNull().default(false),
    status: text('status').notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('conversations_org_user_idx').on(table.organizationId, table.userId)],
);

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    role: text('role').notNull(),
    content: text('content').notNull(),
    partsJson: jsonb('parts_json').$type<Record<string, unknown>>().notNull().default({}),
    requestId: uuid('request_id'),
    decisionId: uuid('decision_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('messages_conv_created_idx').on(table.conversationId, table.createdAt)],
);

export const decisionRequests = pgTable(
  'decision_requests',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    departmentId: uuid('department_id').references(() => departments.id, { onDelete: 'set null' }),
    requesterId: uuid('requester_id').notNull(),
    conversationId: uuid('conversation_id').references(() => conversations.id, {
      onDelete: 'set null',
    }),
    title: text('title').notNull(),
    description: text('description').notNull(),
    category: text('category').notNull(),
    actionType: text('action_type').notNull(),
    targetResource: text('target_resource').notNull(),
    amountMinor: bigint('amount_minor', { mode: 'number' }).notNull().default(0),
    currencyCode: char('currency_code', { length: 3 }).notNull().default('USD'),
    evidenceItemIdsJson: jsonb('evidence_item_ids_json').$type<string[]>().notNull().default([]),
    status: text('status').notNull().default('submitted'),
    currentDecisionId: uuid('current_decision_id'),
    submittedAt: timestamp('submitted_at', { withTimezone: true }).notNull().defaultNow(),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('decision_requests_org_status_idx').on(table.organizationId, table.status),
    index('decision_requests_org_requester_idx').on(table.organizationId, table.requesterId),
  ],
);

export const decisions = pgTable(
  'decisions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    requestId: uuid('request_id')
      .notNull()
      .references(() => decisionRequests.id, { onDelete: 'restrict' }),
    runId: text('run_id').notNull(),
    correlationId: text('correlation_id').notNull(),
    outcome: text('outcome').notNull(),
    reasonSummary: text('reason_summary').notNull(),
    reasonCodesJson: jsonb('reason_codes_json').$type<string[]>().notNull().default([]),
    riskLevel: text('risk_level').notNull(),
    policyVersionIdsJson: jsonb('policy_version_ids_json').$type<string[]>().notNull().default([]),
    evidenceVersionIdsJson: jsonb('evidence_version_ids_json')
      .$type<string[]>()
      .notNull()
      .default([]),
    ruleEvaluationsJson: jsonb('rule_evaluations_json')
      .$type<Array<Record<string, unknown>>>()
      .notNull()
      .default([]),
    missingFieldsJson: jsonb('missing_fields_json').$type<string[]>().notNull().default([]),
    advisorySignalsJson: jsonb('advisory_signals_json').$type<Record<string, unknown> | null>(),
    simulatedActionJson: jsonb('simulated_action_json')
      .$type<Record<string, unknown>>()
      .notNull()
      .default({}),
    modelUsageJson: jsonb('model_usage_json').$type<Record<string, unknown> | null>(),
    eventsJson: jsonb('events_json').$type<Array<Record<string, unknown>>>().notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('decisions_org_created_idx').on(table.organizationId, table.createdAt),
    index('decisions_org_request_idx').on(table.organizationId, table.requestId),
  ],
);

export const approvalTasks = pgTable(
  'approval_tasks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    requestId: uuid('request_id')
      .notNull()
      .references(() => decisionRequests.id, { onDelete: 'restrict' }),
    decisionId: uuid('decision_id')
      .notNull()
      .references(() => decisions.id, { onDelete: 'restrict' }),
    requesterId: uuid('requester_id').notNull(),
    assignedRole: text('assigned_role').notNull().default('reviewer'),
    assignedToUserId: uuid('assigned_to_user_id'),
    amountMinor: bigint('amount_minor', { mode: 'number' }).notNull().default(0),
    currencyCode: char('currency_code', { length: 3 }).notNull().default('USD'),
    status: text('status').notNull().default('pending'),
    notes: text('notes'),
    actedBy: uuid('acted_by'),
    actedAt: timestamp('acted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('approval_tasks_org_status_idx').on(table.organizationId, table.status)],
);

export const exceptions = pgTable(
  'exceptions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    policyId: uuid('policy_id')
      .notNull()
      .references(() => policies.id, { onDelete: 'restrict' }),
    beneficiaryScope: text('beneficiary_scope').notNull().default('user'),
    beneficiaryLabel: text('beneficiary_label').notNull(),
    justification: text('justification').notNull(),
    maxAmountMinor: bigint('max_amount_minor', { mode: 'number' }),
    currencyCode: char('currency_code', { length: 3 }).notNull().default('USD'),
    validFrom: timestamp('valid_from', { withTimezone: true }).notNull(),
    validTo: timestamp('valid_to', { withTimezone: true }).notNull(),
    evidenceVersionId: uuid('evidence_version_id').references(() => evidenceVersions.id, {
      onDelete: 'set null',
    }),
    status: text('status').notNull().default('pending'),
    requestedBy: uuid('requested_by').notNull(),
    approvedBy: uuid('approved_by'),
    approvedAt: timestamp('approved_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('exceptions_org_status_idx').on(table.organizationId, table.status)],
);

export const workflows = pgTable(
  'workflows',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    triggerType: text('trigger_type').notNull(),
    nodesJson: jsonb('nodes_json').$type<Array<Record<string, unknown>>>().notNull().default([]),
    edgesJson: jsonb('edges_json').$type<Array<Record<string, unknown>>>().notNull().default([]),
    version: integer('version').notNull().default(1),
    status: text('status').notNull().default('draft'),
    createdBy: uuid('created_by').notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('workflows_org_status_idx').on(table.organizationId, table.status)],
);

export const workflowExecutions = pgTable(
  'workflow_executions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    workflowId: uuid('workflow_id')
      .notNull()
      .references(() => workflows.id, { onDelete: 'restrict' }),
    simulated: boolean('simulated').notNull().default(true),
    status: text('status').notNull().default('completed'),
    stepsJson: jsonb('steps_json').$type<Array<Record<string, unknown>>>().notNull().default([]),
    triggeredBy: uuid('triggered_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('workflow_executions_wf_idx').on(table.workflowId)],
);

export const apiKeys = pgTable(
  'api_keys',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    keyPrefix: text('key_prefix').notNull(),
    keyHash: text('key_hash').notNull().unique(),
    scopesJson: jsonb('scopes_json').$type<string[]>().notNull().default([]),
    createdBy: uuid('created_by').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('api_keys_org_idx').on(table.organizationId)],
);

export const webhooks = pgTable(
  'webhooks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    targetUrl: text('target_url').notNull(),
    eventsJson: jsonb('events_json').$type<string[]>().notNull().default([]),
    secretHash: text('secret_hash').notNull(),
    status: text('status').notNull().default('active'),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('webhooks_org_idx').on(table.organizationId)],
);

export const webhookDeliveries = pgTable(
  'webhook_deliveries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    webhookId: uuid('webhook_id')
      .notNull()
      .references(() => webhooks.id, { onDelete: 'cascade' }),
    eventType: text('event_type').notNull(),
    status: text('status').notNull(),
    simulated: boolean('simulated').notNull().default(true),
    statusCode: integer('status_code'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('webhook_deliveries_wh_idx').on(table.webhookId)],
);

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    recipientUserId: uuid('recipient_user_id').references(() => users.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    title: text('title').notNull(),
    message: text('message').notNull(),
    resourceType: text('resource_type'),
    resourceId: uuid('resource_id'),
    readAt: timestamp('read_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('notifications_org_created_idx').on(table.organizationId, table.createdAt)],
);
