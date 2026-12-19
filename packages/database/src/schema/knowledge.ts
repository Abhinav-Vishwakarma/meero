import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { departments, organizations } from './identity.js';

/**
 * Purely relational knowledge chunk metadata & text store.
 * Vectors are stored exclusively in Qdrant via @meero/vector-store (zero pgvector).
 */
export const knowledgeChunks = pgTable(
  'knowledge_chunks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    sourceType: text('source_type').notNull(), // 'document' | 'policy'
    sourceId: uuid('source_id').notNull(),
    versionId: uuid('version_id').notNull(),
    versionNumber: integer('version_number').notNull().default(1),
    departmentId: uuid('department_id').references(() => departments.id, {
      onDelete: 'set null',
    }),
    category: text('category').notNull().default('other'),
    title: text('title').notNull(),
    sectionHeading: text('section_heading'),
    pageNumber: integer('page_number'),
    chunkIndex: integer('chunk_index').notNull(),
    content: text('content').notNull(),
    contentHash: text('content_hash').notNull(),
    approvalStatus: text('approval_status').notNull().default('approved'),
    visibilityScope: text('visibility_scope').notNull().default('org'), // 'org' | 'department' | 'admin_only'
    embeddingModelVersion: text('embedding_model_version'),
    indexedAt: timestamp('indexed_at', { withTimezone: true }),
    isActive: boolean('is_active').notNull().default(true),
    metadataJson: jsonb('metadata_json').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('knowledge_chunks_org_active_idx').on(
      table.organizationId,
      table.isActive,
      table.sourceType,
    ),
    index('knowledge_chunks_org_source_idx').on(table.organizationId, table.sourceId),
  ],
);

/**
 * Authoritative indexing status tracked per document/policy in PostgreSQL.
 */
export const documentIndexingState = pgTable(
  'document_indexing_state',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    sourceType: text('source_type').notNull(), // 'document' | 'policy'
    sourceId: uuid('source_id').notNull(),
    versionId: uuid('version_id').notNull(),
    status: text('status').notNull().default('pending'), // 'pending' | 'indexing' | 'indexed' | 'failed'
    indexedChunkCount: integer('indexed_chunk_count').notNull().default(0),
    embeddedChunkCount: integer('embedded_chunk_count').notNull().default(0),
    lastIndexedAt: timestamp('last_indexed_at', { withTimezone: true }),
    lastError: text('last_error'),
    retryCount: integer('retry_count').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('doc_indexing_org_source_idx').on(
      table.organizationId,
      table.sourceType,
      table.sourceId,
    ),
  ],
);

/**
 * Transactional outbox guaranteeing reliable PostgreSQL <-> Qdrant synchronization.
 */
export const vectorSyncOutbox = pgTable(
  'vector_sync_outbox',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    eventType: text('event_type').notNull(), // 'upsert_version' | 'delete_document' | 'deactivate_version'
    sourceType: text('source_type').notNull(), // 'document' | 'policy'
    sourceId: uuid('source_id').notNull(),
    versionId: uuid('version_id'),
    status: text('status').notNull().default('pending'), // 'pending' | 'processing' | 'completed' | 'failed'
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    processedAt: timestamp('processed_at', { withTimezone: true }),
  },
  (table) => [index('vector_sync_outbox_status_idx').on(table.status, table.createdAt)],
);
