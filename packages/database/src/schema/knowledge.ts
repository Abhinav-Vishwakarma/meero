import {
  boolean,
  customType,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { departments, organizations } from './identity.js';

const pgVector768 = customType<{ data: number[]; driverData: string }>({
  dataType() {
    return 'vector(768)';
  },
  toDriver(value: number[]): string {
    return `[${value.join(',')}]`;
  },
  fromDriver(value: string): number[] {
    const trimmed = value.replace(/^\[|\]$/g, '').trim();
    if (!trimmed) return [];
    return trimmed.split(',').map((n) => Number.parseFloat(n));
  },
});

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
    embedding: pgVector768('embedding'),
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
