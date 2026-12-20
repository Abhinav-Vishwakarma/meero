import { randomUUID } from 'node:crypto';
import {
  EvidenceManualCreateSchema,
  EvidenceVerifySchema,
  type AttachmentAnalysis,
} from '@meero/contracts';
import { and, companyRecords, desc, eq, evidenceItems, evidenceVersions } from '@meero/database';
import { buildTenantObjectKey, sanitizeFilename, validateFileBuffer } from '@meero/storage';
import type { MeeroFastifyApp } from '../app.js';
import { isUuid, recordAuditEvent, requireDatabase } from '../lib/audit.js';
import { analyzeAttachment } from '../lib/attachment-analysis.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

export function registerEvidenceRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get('/api/v1/evidence', { schema: { tags: ['evidence'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'evidence:read', actor.organizationId, actor.isDemoOrg);
    const db = requireDatabase(deps.db);

    const items = await db
      .select()
      .from(evidenceItems)
      .where(eq(evidenceItems.organizationId, actor.organizationId))
      .orderBy(desc(evidenceItems.updatedAt));

    const versions = await db
      .select()
      .from(evidenceVersions)
      .where(eq(evidenceVersions.organizationId, actor.organizationId))
      .orderBy(desc(evidenceVersions.versionNumber));

    return {
      items: items.map((item) => ({
        ...item,
        currentVersion: versions.find((v) => v.id === item.currentVersionId) ?? null,
      })),
    };
  });

  // Upload supporting evidence file (multipart)
  app.post('/api/v1/evidence', { schema: { tags: ['evidence'] } }, async (req, reply) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'evidence:upload', actor.organizationId, actor.isDemoOrg);
    const db = requireDatabase(deps.db);

    if (req.isMultipart()) {
      if (!deps.storage) throw new ApiHttpError(503, 'STORAGE_ERROR', 'Storage unavailable.');
      const filePart = await req.file();
      if (!filePart) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Missing file attachment.');

      const buffer = new Uint8Array(await filePart.toBuffer());
      const safeName = sanitizeFilename(filePart.filename);
      const validation = validateFileBuffer(buffer, filePart.mimetype);
      if (!validation.valid) throw new ApiHttpError(400, 'VALIDATION_ERROR', validation.reason);

      const fields = filePart.fields as Record<string, { value?: string } | undefined>;
      const label = fields.label?.value?.trim() || safeName;
      const amountRaw = fields.amountMinor?.value;
      const amountMinor =
        amountRaw && /^\d+$/.test(amountRaw) ? Number.parseInt(amountRaw, 10) : undefined;
      let analysis: AttachmentAnalysis = { extractionStatus: 'failed', extractedText: '' };
      let extractionError: string | undefined;
      try {
        analysis = await analyzeAttachment(buffer, validation.verifiedMimeType, safeName);
      } catch (error: unknown) {
        extractionError = error instanceof Error ? error.message : 'Attachment extraction failed.';
      }

      const [matchedRecord] = analysis.transactionId
        ? await db
            .select({ id: companyRecords.id, verificationStatus: companyRecords.verificationStatus })
            .from(companyRecords)
            .where(
              and(
                eq(companyRecords.organizationId, actor.organizationId),
                eq(companyRecords.externalId, analysis.transactionId),
              ),
            )
            .limit(1)
        : [];

      const [item] = await db
        .insert(evidenceItems)
        .values({
          organizationId: actor.organizationId,
          ownerId: actor.principalId,
          sourceType: 'uploaded_unverified',
          authorityLevel: 30,
          status: 'pending',
        })
        .returning();
      if (!item) throw new ApiHttpError(500, 'INTERNAL_ERROR', 'Failed to create evidence item.');

      const versionId = randomUUID();
      const objectKey = buildTenantObjectKey(actor.organizationId, item.id, versionId, safeName);
      const { storageDriver } = await deps.storage.putObject(
        objectKey,
        buffer,
        validation.verifiedMimeType,
      );

      const [ver] = await db
        .insert(evidenceVersions)
        .values({
          id: versionId,
          organizationId: actor.organizationId,
          evidenceItemId: item.id,
          versionNumber: 1,
          objectKey,
          originalFilename: safeName,
          mimeType: validation.verifiedMimeType,
          byteSize: buffer.byteLength,
          sha256Hash: validation.sha256Hash,
          scanStatus: 'pending',
          extractedDataJson: {
            label,
            storageDriver,
            ...analysis,
            extractionStatus: extractionError ? 'failed' : analysis.extractionStatus,
            ...(extractionError ? { extractionError } : {}),
            ...(matchedRecord
              ? {
                  authoritativeRecord: {
                    id: matchedRecord.id,
                    verificationStatus: matchedRecord.verificationStatus,
                  },
                }
              : {}),
            ...(amountMinor !== undefined ? { amountMinor, currencyCode: 'USD' } : {}),
          },
          uploadedBy: actor.principalId,
        })
        .returning();

      const [updated] = await db
        .update(evidenceItems)
        .set({ currentVersionId: ver?.id ?? null, updatedAt: new Date() })
        .where(eq(evidenceItems.id, item.id))
        .returning();

      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: 'evidence.uploaded',
        resourceType: 'evidence_item',
        resourceId: item.id,
        outcome: 'success',
        metadata: { filename: safeName, storageDriver },
      });

      return reply.code(201).send({ ...updated, currentVersion: ver });
    }

    // JSON manual evidence record
    const body = EvidenceManualCreateSchema.parse(req.body);
    const [item] = await db
      .insert(evidenceItems)
      .values({
        organizationId: actor.organizationId,
        ownerId: actor.principalId,
        departmentId: body.departmentId ?? null,
        sourceType: body.sourceType,
        authorityLevel:
          body.sourceType === 'authoritative_system'
            ? 100
            : body.sourceType === 'internal_record'
              ? 85
              : body.sourceType === 'verified_upload'
                ? 70
                : 20,
        status: 'pending',
      })
      .returning();
    if (!item) throw new ApiHttpError(500, 'INTERNAL_ERROR', 'Failed to create evidence item.');

    const [ver] = await db
      .insert(evidenceVersions)
      .values({
        organizationId: actor.organizationId,
        evidenceItemId: item.id,
        versionNumber: 1,
        objectKey: `manual/${actor.organizationId}/${item.id}`,
        originalFilename: `${sanitizeFilename(body.label)}.json`,
        mimeType: 'application/json',
        byteSize: Buffer.byteLength(body.summary, 'utf8'),
        sha256Hash: `manual-${randomUUID()}`,
        scanStatus: 'pending',
        extractedDataJson: {
          label: body.label,
          summary: body.summary,
          receiptPresent: body.receiptPresent ?? false,
          ...(body.amountMinor !== undefined ? { amountMinor: body.amountMinor } : {}),
          ...(body.currencyCode ? { currencyCode: body.currencyCode } : {}),
          ...(body.metadata ?? {}),
        },
        uploadedBy: actor.principalId,
      })
      .returning();

    const [updated] = await db
      .update(evidenceItems)
      .set({ currentVersionId: ver?.id ?? null, updatedAt: new Date() })
      .where(eq(evidenceItems.id, item.id))
      .returning();

    return reply.code(201).send({ ...updated, currentVersion: ver });
  });

  app.post<{ Params: { id: string } }>(
    '/api/v1/evidence/:id/verify',
    { schema: { tags: ['evidence'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'evidence:verify', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid evidence ID.');
      const body = EvidenceVerifySchema.parse(req.body ?? {});
      const db = requireDatabase(deps.db);

      const [existing] = await db
        .select()
        .from(evidenceItems)
        .where(
          and(
            eq(evidenceItems.id, req.params.id),
            eq(evidenceItems.organizationId, actor.organizationId),
          ),
        )
        .limit(1);
      if (!existing) throw new ApiHttpError(404, 'NOT_FOUND', 'Evidence item not found.');

      const [updated] = await db
        .update(evidenceItems)
        .set({
          status: 'verified',
          sourceType:
            existing.sourceType === 'uploaded_unverified' ? 'verified_upload' : existing.sourceType,
          authorityLevel: body.authorityLevel ?? Math.max(existing.authorityLevel, 70),
          updatedAt: new Date(),
        })
        .where(eq(evidenceItems.id, existing.id))
        .returning();

      if (existing.currentVersionId) {
        await db
          .update(evidenceVersions)
          .set({ scanStatus: 'verified' })
          .where(eq(evidenceVersions.id, existing.currentVersionId));
      }

      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: 'evidence.verified',
        resourceType: 'evidence_item',
        resourceId: existing.id,
        outcome: 'success',
        metadata: { notes: body.notes ?? '' },
      });

      return updated;
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/v1/evidence/:id/reject',
    { schema: { tags: ['evidence'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'evidence:verify', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid evidence ID.');
      const db = requireDatabase(deps.db);

      const [updated] = await db
        .update(evidenceItems)
        .set({ status: 'rejected', updatedAt: new Date() })
        .where(
          and(
            eq(evidenceItems.id, req.params.id),
            eq(evidenceItems.organizationId, actor.organizationId),
          ),
        )
        .returning();
      if (!updated) throw new ApiHttpError(404, 'NOT_FOUND', 'Evidence item not found.');

      if (updated.currentVersionId) {
        await db
          .update(evidenceVersions)
          .set({ scanStatus: 'rejected' })
          .where(eq(evidenceVersions.id, updated.currentVersionId));
      }

      return updated;
    },
  );

  app.get<{ Params: { id: string } }>(
    '/api/v1/evidence/:id/download',
    { schema: { tags: ['evidence'] } },
    async (req, reply) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'evidence:read', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid evidence ID.');
      const db = requireDatabase(deps.db);
      if (!deps.storage) throw new ApiHttpError(503, 'STORAGE_ERROR', 'Storage unavailable.');

      const [item] = await db
        .select()
        .from(evidenceItems)
        .where(
          and(
            eq(evidenceItems.id, req.params.id),
            eq(evidenceItems.organizationId, actor.organizationId),
          ),
        )
        .limit(1);
      if (!item || !item.currentVersionId) throw new ApiHttpError(404, 'NOT_FOUND', 'Evidence not found.');

      const [ver] = await db
        .select()
        .from(evidenceVersions)
        .where(eq(evidenceVersions.id, item.currentVersionId))
        .limit(1);
      if (!ver) throw new ApiHttpError(404, 'NOT_FOUND', 'Evidence version not found.');

      if (ver.objectKey.startsWith('manual/')) {
        return reply
          .header('Content-Type', 'application/json')
          .send(ver.extractedDataJson);
      }

      const driver = (ver.extractedDataJson as { storageDriver?: string }).storageDriver;
      const data = await deps.storage.getObject(ver.objectKey, driver);
      return reply
        .header('Content-Type', ver.mimeType)
        .header('Content-Disposition', `attachment; filename="${sanitizeFilename(ver.originalFilename)}"`)
        .send(Buffer.from(data));
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/v1/evidence/:id',
    { schema: { tags: ['evidence'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'evidence:verify', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid evidence ID.');
      const db = requireDatabase(deps.db);

      const [existing] = await db
        .select()
        .from(evidenceItems)
        .where(
          and(
            eq(evidenceItems.id, req.params.id),
            eq(evidenceItems.organizationId, actor.organizationId),
          ),
        )
        .limit(1);
      if (!existing) throw new ApiHttpError(404, 'NOT_FOUND', 'Evidence item not found.');

      try {
        await db
          .update(evidenceItems)
          .set({ currentVersionId: null })
          .where(
            and(
              eq(evidenceItems.id, existing.id),
              eq(evidenceItems.organizationId, actor.organizationId),
            ),
          );

        await db
          .delete(evidenceVersions)
          .where(
            and(
              eq(evidenceVersions.evidenceItemId, existing.id),
              eq(evidenceVersions.organizationId, actor.organizationId),
            ),
          );

        await db
          .delete(evidenceItems)
          .where(
            and(
              eq(evidenceItems.id, existing.id),
              eq(evidenceItems.organizationId, actor.organizationId),
            ),
          );
      } catch {
        throw new ApiHttpError(
          409,
          'POLICY_CONFLICT',
          'This evidence item is linked to historical decisions and cannot be permanently deleted.',
        );
      }

      return { deleted: true, id: existing.id };
    },
  );
}
