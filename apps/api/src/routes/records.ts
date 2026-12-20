import {
  generateAiCsvPrompt,
  generateCsvTemplate,
  neutralizeCsvCell,
  parseCsvRows,
  RECORD_SCHEMAS,
  RecordTypeSchema,
  type RecordSchemaDef,
  type RecordType,
} from '@meero/contracts';
import { and, companyRecords, csvImportJobs, desc, eq, isNull } from '@meero/database';
import { z } from 'zod';
import type { MeeroFastifyApp } from '../app.js';
import { isUuid, recordAuditEvent, requireDatabase } from '../lib/audit.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

interface RowValidationError {
  rowNumber: number;
  externalId: string;
  field: string;
  message: string;
}

function validateRecordRow(
  schema: RecordSchemaDef,
  raw: Record<string, string>,
  rowNumber: number,
  seenIds: Set<string>,
): { valid: boolean; externalId: string; errors: RowValidationError[] } {
  const errors: RowValidationError[] = [];
  const externalId = (raw[schema.idField] ?? '').trim();

  if (!externalId) {
    errors.push({
      rowNumber,
      externalId: '',
      field: schema.idField,
      message: `Missing required ID field "${schema.idField}".`,
    });
  } else if (seenIds.has(externalId)) {
    errors.push({
      rowNumber,
      externalId,
      field: schema.idField,
      message: `Duplicate ${schema.idField}: "${externalId}".`,
    });
  } else {
    seenIds.add(externalId);
  }

  for (const field of schema.fields) {
    const val = (raw[field.name] ?? '').trim();
    if (field.required && !val) {
      errors.push({
        rowNumber,
        externalId,
        field: field.name,
        message: `Required field "${field.name}" is empty.`,
      });
      continue;
    }
    if (!val) continue;

    if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      errors.push({ rowNumber, externalId, field: field.name, message: `Invalid email: "${val}".` });
    }
    if ((field.type === 'integer' || field.type === 'money_minor') && !/^\d+$/.test(val)) {
      errors.push({
        rowNumber,
        externalId,
        field: field.name,
        message: `Must be a non-negative integer: "${val}".`,
      });
    }
    if (field.type === 'currency' && !/^[A-Z]{3}$/.test(val)) {
      errors.push({
        rowNumber,
        externalId,
        field: field.name,
        message: `Must be 3-letter uppercase ISO currency code: "${val}".`,
      });
    }
    if (field.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      errors.push({
        rowNumber,
        externalId,
        field: field.name,
        message: `Date must be YYYY-MM-DD: "${val}".`,
      });
    }
    if (field.type === 'enum' && field.enumValues && !field.enumValues.includes(val)) {
      errors.push({
        rowNumber,
        externalId,
        field: field.name,
        message: `Invalid value "${val}". Allowed: ${field.enumValues.join(', ')}.`,
      });
    }
  }

  return { valid: errors.length === 0, externalId, errors };
}

function detectCircularManagers(rows: Array<Record<string, string>>): RowValidationError[] {
  const managerMap = new Map<string, string>();
  for (const r of rows) {
    const id = (r.employee_id ?? '').trim();
    const mgr = (r.manager_id ?? '').trim();
    if (id && mgr) managerMap.set(id, mgr);
  }
  const errors: RowValidationError[] = [];
  rows.forEach((r, idx) => {
    const id = (r.employee_id ?? '').trim();
    if (!id) return;
    const visited = new Set<string>([id]);
    let cur = managerMap.get(id);
    while (cur) {
      if (visited.has(cur)) {
        errors.push({
          rowNumber: idx + 2,
          externalId: id,
          field: 'manager_id',
          message: `Circular manager hierarchy detected involving "${id}" and "${cur}".`,
        });
        break;
      }
      visited.add(cur);
      cur = managerMap.get(cur);
    }
  });
  return errors;
}

const AiPromptBodySchema = z.object({
  companyName: z.string().min(2).max(120).default('Nexora Technologies Pvt. Ltd.'),
  rowCount: z.number().int().min(1).max(200).default(10),
  mode: z.enum(['fictional', 'format_existing']).default('fictional'),
  departmentScope: z.string().max(120).optional(),
  referenceIds: z.array(z.string().max(80)).max(50).optional(),
});

const ImportBodySchema = z.object({
  csvText: z.string().min(1).max(2_000_000),
  filename: z.string().min(1).max(160).default('import.csv'),
  mode: z.enum(['insert_only', 'upsert']).default('insert_only'),
});

export function registerRecordRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  // Schema registry for all 11 predefined record modules
  app.get('/api/v1/records/schemas', { schema: { tags: ['records'] } }, async () => ({
    items: Object.values(RECORD_SCHEMAS),
  }));

  // List records by type
  app.get<{ Params: { type: string }; Querystring: { q?: string } }>(
    '/api/v1/records/:type',
    { schema: { tags: ['records'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:read', actor.organizationId, actor.isDemoOrg);
      const recordType = RecordTypeSchema.parse(req.params.type);
      const db = requireDatabase(deps.db);

      const rows = await db
        .select()
        .from(companyRecords)
        .where(
          and(
            eq(companyRecords.organizationId, actor.organizationId),
            eq(companyRecords.recordType, recordType),
            isNull(companyRecords.archivedAt),
          ),
        )
        .orderBy(desc(companyRecords.updatedAt))
        .limit(500);

      const q = req.query.q?.trim().toLowerCase() ?? '';
      const filtered = q
        ? rows.filter((r) => JSON.stringify(r.dataJson).toLowerCase().includes(q))
        : rows;

      return { schema: RECORD_SCHEMAS[recordType], items: filtered };
    },
  );

  // Download CSV template
  app.get<{ Params: { type: string } }>(
    '/api/v1/records/:type/template',
    { schema: { tags: ['records'] } },
    async (req, reply) => {
      const recordType = RecordTypeSchema.parse(req.params.type);
      const csv = generateCsvTemplate(recordType);
      return reply
        .header('Content-Type', 'text/csv; charset=utf-8')
        .header('Content-Disposition', `attachment; filename="${recordType}-template.csv"`)
        .send(csv);
    },
  );

  // Dynamic AI CSV generation prompt (never exposes private PII)
  app.post<{ Params: { type: string } }>(
    '/api/v1/records/:type/ai-prompt',
    { schema: { tags: ['records'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:read', actor.organizationId, actor.isDemoOrg);
      const recordType = RecordTypeSchema.parse(req.params.type);
      const body = AiPromptBodySchema.parse(req.body ?? {});

      return {
        recordType,
        prompt: generateAiCsvPrompt(recordType, {
          companyName: body.companyName,
          rowCount: body.rowCount,
          mode: body.mode,
          ...(body.departmentScope ? { departmentScope: body.departmentScope } : {}),
          ...(body.referenceIds ? { referenceIds: body.referenceIds } : {}),
        }),
      };
    },
  );

  // Formula-injection-safe CSV export
  app.get<{ Params: { type: string } }>(
    '/api/v1/records/:type/export',
    { schema: { tags: ['records'] } },
    async (req, reply) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:read', actor.organizationId, actor.isDemoOrg);
      const recordType = RecordTypeSchema.parse(req.params.type);
      const schema = RECORD_SCHEMAS[recordType];
      const db = requireDatabase(deps.db);

      const rows = await db
        .select()
        .from(companyRecords)
        .where(
          and(
            eq(companyRecords.organizationId, actor.organizationId),
            eq(companyRecords.recordType, recordType),
            isNull(companyRecords.archivedAt),
          ),
        );

      const header = schema.fields.map((f) => f.name).join(',');
      const lines = rows.map((r) =>
        schema.fields.map((f) => neutralizeCsvCell(r.dataJson[f.name])).join(','),
      );
      return reply
        .header('Content-Type', 'text/csv; charset=utf-8')
        .header('Content-Disposition', `attachment; filename="${recordType}-export.csv"`)
        .send([header, ...lines].join('\n'));
    },
  );

  // Manual record creation
  app.post<{ Params: { type: string } }>(
    '/api/v1/records/:type',
    { schema: { tags: ['records'] } },
    async (req, reply) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'evidence:upload', actor.organizationId, actor.isDemoOrg);
      const recordType: RecordType = RecordTypeSchema.parse(req.params.type);
      const schema = RECORD_SCHEMAS[recordType];
      const db = requireDatabase(deps.db);
      const raw = (req.body ?? {}) as Record<string, string>;

      const validation = validateRecordRow(schema, raw, 1, new Set());
      if (!validation.valid) {
        throw new ApiHttpError(
          400,
          'VALIDATION_ERROR',
          validation.errors.map((e) => e.message).join(' '),
        );
      }

      const [created] = await db
        .insert(companyRecords)
        .values({
          organizationId: actor.organizationId,
          recordType,
          externalId: validation.externalId,
          dataJson: raw,
          verificationStatus: 'pending',
          source: 'manual',
          createdBy: actor.principalId,
        })
        .returning();

      if (created) {
        await recordAuditEvent(db, {
          organizationId: actor.organizationId,
          correlationId: req.correlationId,
          actorType: 'user',
          actorId: actor.principalId,
          action: `record.${recordType}.created`,
          resourceType: 'company_record',
          resourceId: created.id,
          outcome: 'success',
          metadata: { externalId: created.externalId },
        });
      }

      return reply.code(201).send(created);
    },
  );

  // Verify record (authorized reviewers/admins only)
  app.post<{ Params: { type: string; id: string } }>(
    '/api/v1/records/:type/:id/verify',
    { schema: { tags: ['records'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'evidence:verify', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid record ID.');
      const db = requireDatabase(deps.db);

      const [updated] = await db
        .update(companyRecords)
        .set({
          verificationStatus: 'verified',
          verifiedBy: actor.principalId,
          verifiedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(companyRecords.id, req.params.id),
            eq(companyRecords.organizationId, actor.organizationId),
          ),
        )
        .returning();
      if (!updated) throw new ApiHttpError(404, 'NOT_FOUND', 'Record not found.');
      return updated;
    },
  );

  // Archive record
  app.post<{ Params: { type: string; id: string } }>(
    '/api/v1/records/:type/:id/archive',
    { schema: { tags: ['records'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:retire', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid record ID.');
      const db = requireDatabase(deps.db);

      const [updated] = await db
        .update(companyRecords)
        .set({ archivedAt: new Date(), updatedAt: new Date() })
        .where(
          and(
            eq(companyRecords.id, req.params.id),
            eq(companyRecords.organizationId, actor.organizationId),
          ),
        )
        .returning();
      if (!updated) throw new ApiHttpError(404, 'NOT_FOUND', 'Record not found.');
      return updated;
    },
  );

  // CSV Import Preview (no persistence)
  app.post<{ Params: { type: string } }>(
    '/api/v1/records/:type/import/preview',
    { schema: { tags: ['records'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'evidence:upload', actor.organizationId, actor.isDemoOrg);
      const recordType = RecordTypeSchema.parse(req.params.type);
      const schema = RECORD_SCHEMAS[recordType];
      const body = ImportBodySchema.parse(req.body);
      const db = requireDatabase(deps.db);

      const parsed = parseCsvRows(body.csvText);
      const expected = schema.fields.map((f) => f.name);
      const missingColumns = expected.filter(
        (name) =>
          schema.fields.find((f) => f.name === name)?.required && !parsed.headers.includes(name),
      );
      const unexpectedColumns = parsed.headers.filter((h) => !expected.includes(h));

      const existingRows = await db
        .select({ externalId: companyRecords.externalId })
        .from(companyRecords)
        .where(
          and(
            eq(companyRecords.organizationId, actor.organizationId),
            eq(companyRecords.recordType, recordType),
          ),
        );
      const existingIds = new Set(existingRows.map((r) => r.externalId));

      const seenIds = new Set<string>();
      const errors: RowValidationError[] = [];
      let newCount = 0;
      let updateCount = 0;
      let skipCount = 0;
      let invalidCount = 0;

      parsed.rows.forEach((row, idx) => {
        const res = validateRecordRow(schema, row, idx + 2, seenIds);
        if (!res.valid) {
          invalidCount++;
          errors.push(...res.errors);
        } else if (existingIds.has(res.externalId)) {
          if (body.mode === 'upsert') updateCount++;
          else skipCount++;
        } else {
          newCount++;
        }
      });

      if (recordType === 'employees') {
        const cycleErrors = detectCircularManagers(parsed.rows);
        if (cycleErrors.length > 0) {
          invalidCount += cycleErrors.length;
          errors.push(...cycleErrors);
        }
      }

      return {
        recordType,
        totalRows: parsed.rows.length,
        missingColumns,
        unexpectedColumns,
        summary: { newCount, updateCount, skipCount, invalidCount },
        errors: errors.slice(0, 100),
        sampleRows: parsed.rows.slice(0, 10),
      };
    },
  );

  // CSV Import Commit (uploaded rows default to verificationStatus='pending')
  app.post<{ Params: { type: string } }>(
    '/api/v1/records/:type/import/commit',
    { schema: { tags: ['records'] } },
    async (req, reply) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'evidence:upload', actor.organizationId, actor.isDemoOrg);
      const recordType = RecordTypeSchema.parse(req.params.type);
      const schema = RECORD_SCHEMAS[recordType];
      const body = ImportBodySchema.parse(req.body);
      const db = requireDatabase(deps.db);

      const parsed = parseCsvRows(body.csvText);
      const seenIds = new Set<string>();
      const errors: RowValidationError[] = [];
      let insertedCount = 0;
      let updatedCount = 0;
      let skippedCount = 0;
      let invalidCount = 0;

      const cycleErrors = recordType === 'employees' ? detectCircularManagers(parsed.rows) : [];
      const cycleIds = new Set(cycleErrors.map((e) => e.externalId));
      errors.push(...cycleErrors);

      for (let i = 0; i < parsed.rows.length; i++) {
        const row = parsed.rows[i];
        if (!row) continue;
        const res = validateRecordRow(schema, row, i + 2, seenIds);
        if (!res.valid || cycleIds.has(res.externalId)) {
          invalidCount++;
          errors.push(...res.errors);
          continue;
        }

        const [existing] = await db
          .select()
          .from(companyRecords)
          .where(
            and(
              eq(companyRecords.organizationId, actor.organizationId),
              eq(companyRecords.recordType, recordType),
              eq(companyRecords.externalId, res.externalId),
            ),
          )
          .limit(1);

        if (existing) {
          if (body.mode === 'upsert') {
            await db
              .update(companyRecords)
              .set({
                dataJson: row,
                version: existing.version + 1,
                verificationStatus: 'pending',
                source: 'csv_import',
                updatedAt: new Date(),
              })
              .where(eq(companyRecords.id, existing.id));
            updatedCount++;
          } else {
            skippedCount++;
          }
        } else {
          await db.insert(companyRecords).values({
            organizationId: actor.organizationId,
            recordType,
            externalId: res.externalId,
            dataJson: row,
            version: 1,
            verificationStatus: 'pending',
            source: 'csv_import',
            createdBy: actor.principalId,
          });
          insertedCount++;
        }
      }

      const [job] = await db
        .insert(csvImportJobs)
        .values({
          organizationId: actor.organizationId,
          recordType,
          filename: body.filename,
          mode: body.mode,
          totalRows: parsed.rows.length,
          insertedCount,
          updatedCount,
          skippedCount,
          invalidCount,
          errorsJson: errors as unknown as Array<Record<string, unknown>>,
          uploadedBy: actor.principalId,
        })
        .returning();

      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: `record.${recordType}.csv_imported`,
        resourceType: 'csv_import_job',
        resourceId: job?.id ?? actor.organizationId,
        outcome: 'success',
        metadata: { insertedCount, updatedCount, skippedCount, invalidCount },
      });

      return reply.code(201).send({
        job,
        insertedCount,
        updatedCount,
        skippedCount,
        invalidCount,
        errors: errors.slice(0, 100),
      });
    },
  );

  // Permanent delete of a company record
  app.delete<{ Params: { type: string; id: string } }>(
    '/api/v1/records/:type/:id',
    { schema: { tags: ['records'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:retire', actor.organizationId, actor.isDemoOrg);
      const recordType = RecordTypeSchema.parse(req.params.type);
      const db = requireDatabase(deps.db);

      const [deleted] = await db
        .delete(companyRecords)
        .where(
          and(
            eq(companyRecords.id, req.params.id),
            eq(companyRecords.organizationId, actor.organizationId),
            eq(companyRecords.recordType, recordType),
          ),
        )
        .returning();
      if (!deleted) throw new ApiHttpError(404, 'NOT_FOUND', 'Record not found.');

      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: `record.${recordType}.deleted`,
        resourceType: 'company_record',
        resourceId: deleted.id,
        outcome: 'success',
        metadata: { externalId: deleted.externalId },
      });

      return { deleted: true, id: deleted.id };
    },
  );
}
