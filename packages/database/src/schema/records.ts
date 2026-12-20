import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { organizations } from './identity.js';

/**
 * Authoritative tenant-scoped company records hub table backing predefined
 * extensible schemas (customers, transactions, vendors, invoices, expenses,
 * leave_balances, access_records, etc.). Uploaded CSV rows default to 'pending'.
 */
export const companyRecords = pgTable(
  'company_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    recordType: text('record_type').notNull(),
    externalId: text('external_id').notNull(),
    dataJson: jsonb('data_json').$type<Record<string, unknown>>().notNull().default({}),
    version: integer('version').notNull().default(1),
    verificationStatus: text('verification_status').notNull().default('pending'), // 'pending' | 'verified' | 'rejected'
    source: text('source').notNull().default('manual'), // 'manual' | 'csv_import' | 'system'
    verifiedBy: uuid('verified_by'),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('company_records_org_type_ext_idx').on(
      table.organizationId,
      table.recordType,
      table.externalId,
    ),
    index('company_records_org_type_idx').on(table.organizationId, table.recordType),
  ],
);

export const csvImportJobs = pgTable(
  'csv_import_jobs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'restrict' }),
    recordType: text('record_type').notNull(),
    filename: text('filename').notNull(),
    mode: text('mode').notNull().default('insert_only'), // 'insert_only' | 'upsert'
    totalRows: integer('total_rows').notNull().default(0),
    insertedCount: integer('inserted_count').notNull().default(0),
    updatedCount: integer('updated_count').notNull().default(0),
    skippedCount: integer('skipped_count').notNull().default(0),
    invalidCount: integer('invalid_count').notNull().default(0),
    errorsJson: jsonb('errors_json').$type<Array<Record<string, unknown>>>().notNull().default([]),
    uploadedBy: uuid('uploaded_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('csv_import_jobs_org_idx').on(table.organizationId, table.createdAt)],
);
