import { randomUUID } from 'node:crypto';
import { and, companyDocuments, desc, documentIndexingState, documentVersions, eq } from '@meero/database';
import {
  buildTenantObjectKey,
  sanitizeFilename,
  validateFileBuffer,
} from '@meero/storage';
import type { MeeroFastifyApp } from '../app.js';
import { createNotification, isUuid, recordAuditEvent, requireDatabase } from '../lib/audit.js';
import {
  extractDocumentText,
  extractPolicyCandidatesFromText,
} from '../lib/document-parser.js';
import { deactivateKnowledgeSource, indexDocumentVersion } from '../lib/knowledge-service.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

export function registerDocumentRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get<{ Querystring: { category?: string; status?: string; q?: string } }>(
    '/api/v1/documents',
    { schema: { tags: ['documents'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:read', actor.organizationId, actor.isDemoOrg);
      const db = requireDatabase(deps.db);

      const docs = await db
        .select()
        .from(companyDocuments)
        .where(eq(companyDocuments.organizationId, actor.organizationId))
        .orderBy(desc(companyDocuments.updatedAt));

      const versions = await db
        .select()
        .from(documentVersions)
        .where(eq(documentVersions.organizationId, actor.organizationId))
        .orderBy(desc(documentVersions.versionNumber));

      const indexingStates = await db
        .select()
        .from(documentIndexingState)
        .where(eq(documentIndexingState.organizationId, actor.organizationId));

      const q = req.query.q?.trim().toLowerCase() ?? '';
      const filtered = docs
        .filter((d) => (!req.query.category ? true : d.category === req.query.category))
        .filter((d) => (!req.query.status ? true : d.status === req.query.status))
        .filter((d) => (!q ? true : d.title.toLowerCase().includes(q)))
        .map((d) => ({
          ...d,
          currentVersion: versions.find((v) => v.id === d.currentVersionId) ?? null,
          versionCount: versions.filter((v) => v.documentId === d.id).length,
          indexingState:
            indexingStates.find((s) => s.sourceType === 'document' && s.sourceId === d.id) ?? null,
        }));

      return { items: filtered };
    },
  );

  app.get<{ Params: { id: string } }>(
    '/api/v1/documents/:id',
    { schema: { tags: ['documents'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:read', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid document ID.');
      const db = requireDatabase(deps.db);

      const [doc] = await db
        .select()
        .from(companyDocuments)
        .where(
          and(
            eq(companyDocuments.id, req.params.id),
            eq(companyDocuments.organizationId, actor.organizationId),
          ),
        )
        .limit(1);
      if (!doc) throw new ApiHttpError(404, 'NOT_FOUND', 'Document not found.');

      const versions = await db
        .select()
        .from(documentVersions)
        .where(
          and(
            eq(documentVersions.documentId, doc.id),
            eq(documentVersions.organizationId, actor.organizationId),
          ),
        )
        .orderBy(desc(documentVersions.versionNumber));

      return { ...doc, versions };
    },
  );

  app.post('/api/v1/documents', { schema: { tags: ['documents'] } }, async (req, reply) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'policy:create', actor.organizationId, actor.isDemoOrg);
    const db = requireDatabase(deps.db);
    if (!deps.storage) {
      throw new ApiHttpError(503, 'STORAGE_ERROR', 'Object storage is not configured.');
    }

    const filePart = await req.file();
    if (!filePart) {
      throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Please attach a document file.');
    }

    const buffer = new Uint8Array(await filePart.toBuffer());
    const safeName = sanitizeFilename(filePart.filename);
    const fields = filePart.fields as Record<string, { value?: string } | undefined>;
    const title = fields.title?.value?.trim() || safeName;
    const category = fields.category?.value?.trim() || 'company_policy';
    const tagsRaw = fields.tags?.value?.trim() || '';
    const tags = tagsRaw
      ? tagsRaw
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
          .slice(0, 10)
      : [];

    const declaredMime =
      filePart.mimetype && filePart.mimetype !== 'application/octet-stream'
        ? filePart.mimetype
        : safeName.toLowerCase().endsWith('.md')
          ? 'text/markdown'
          : safeName.toLowerCase().endsWith('.txt')
            ? 'text/plain'
            : safeName.toLowerCase().endsWith('.csv')
              ? 'text/csv'
              : safeName.toLowerCase().endsWith('.pdf')
                ? 'application/pdf'
                : safeName.toLowerCase().endsWith('.docx')
                  ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
                  : 'application/octet-stream';

    const validation = validateFileBuffer(buffer, declaredMime);
    if (!validation.valid) {
      throw new ApiHttpError(400, 'VALIDATION_ERROR', validation.reason);
    }

    const [doc] = await db
      .insert(companyDocuments)
      .values({
        organizationId: actor.organizationId,
        title,
        category,
        tags,
        status: 'processing',
        uploadedBy: actor.principalId,
      })
      .returning();
    if (!doc) throw new ApiHttpError(500, 'INTERNAL_ERROR', 'Failed to create document record.');

    const versionId = randomUUID();
    const objectKey = buildTenantObjectKey(actor.organizationId, doc.id, versionId, safeName);

    const { storageDriver } = await deps.storage.putObject(
      objectKey,
      buffer,
      validation.verifiedMimeType,
    );

    let extractedText = '';
    let processingError: string | null = null;
    let status: 'pending_review' | 'failed' = 'pending_review';
    let facts: Record<string, unknown> = {};

    try {
      extractedText = await extractDocumentText(buffer, validation.verifiedMimeType, safeName);
      facts = { ...extractPolicyCandidatesFromText(extractedText, category) };
    } catch (err: unknown) {
      status = 'failed';
      processingError = err instanceof Error ? err.message : 'Document parsing failed.';
    }

    const [ver] = await db
      .insert(documentVersions)
      .values({
        id: versionId,
        organizationId: actor.organizationId,
        documentId: doc.id,
        versionNumber: 1,
        objectKey,
        storageDriver,
        originalFilename: safeName,
        mimeType: validation.verifiedMimeType,
        byteSize: buffer.byteLength,
        sha256Hash: validation.sha256Hash,
        scanStatus: status === 'failed' ? 'failed' : 'verified',
        extractedText,
        extractedFactsJson: facts,
        processingError,
        uploadedBy: actor.principalId,
      })
      .returning();

    const [updated] = await db
      .update(companyDocuments)
      .set({
        status,
        currentVersionId: ver?.id ?? null,
        updatedAt: new Date(),
      })
      .where(eq(companyDocuments.id, doc.id))
      .returning();

    await recordAuditEvent(db, {
      organizationId: actor.organizationId,
      correlationId: req.correlationId,
      actorType: 'user',
      actorId: actor.principalId,
      action: 'document.uploaded',
      resourceType: 'company_document',
      resourceId: doc.id,
      outcome: 'success',
      metadata: { filename: safeName, storageDriver, status, byteSize: buffer.byteLength },
    });

    await createNotification(db, {
      organizationId: actor.organizationId,
      type: status === 'failed' ? 'document_failed' : 'document_processed',
      title:
        status === 'failed'
          ? `Document processing failed: ${title}`
          : `Document ready for review: ${title}`,
      message:
        status === 'failed'
          ? processingError ?? 'Retry processing from Company Documents.'
          : 'Extracted facts and policy candidates require human review before activation.',
      resourceType: 'company_document',
      resourceId: doc.id,
    });

    return reply.code(201).send({ ...updated, currentVersion: ver });
  });

  app.get<{ Params: { id: string } }>(
    '/api/v1/documents/:id/download',
    { schema: { tags: ['documents'] } },
    async (req, reply) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:read', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid document ID.');
      const db = requireDatabase(deps.db);
      if (!deps.storage) throw new ApiHttpError(503, 'STORAGE_ERROR', 'Storage unavailable.');

      const [doc] = await db
        .select()
        .from(companyDocuments)
        .where(
          and(
            eq(companyDocuments.id, req.params.id),
            eq(companyDocuments.organizationId, actor.organizationId),
          ),
        )
        .limit(1);
      if (!doc || !doc.currentVersionId) {
        throw new ApiHttpError(404, 'NOT_FOUND', 'Document not found.');
      }

      const [ver] = await db
        .select()
        .from(documentVersions)
        .where(eq(documentVersions.id, doc.currentVersionId))
        .limit(1);
      if (!ver) throw new ApiHttpError(404, 'NOT_FOUND', 'Document version not found.');

      const data = await deps.storage.getObject(ver.objectKey, ver.storageDriver);
      return reply
        .header('Content-Type', ver.mimeType)
        .header('Content-Disposition', `attachment; filename="${sanitizeFilename(ver.originalFilename)}"`)
        .send(Buffer.from(data));
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/v1/documents/:id/approve',
    { schema: { tags: ['documents'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:publish', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid document ID.');
      const db = requireDatabase(deps.db);

      const [updated] = await db
        .update(companyDocuments)
        .set({
          status: 'approved',
          reviewedBy: actor.principalId,
          reviewedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(companyDocuments.id, req.params.id),
            eq(companyDocuments.organizationId, actor.organizationId),
          ),
        )
        .returning();
      if (!updated) throw new ApiHttpError(404, 'NOT_FOUND', 'Document not found.');

      // Index approved document version into hybrid RAG store
      if (updated.currentVersionId) {
        const [ver] = await db
          .select()
          .from(documentVersions)
          .where(eq(documentVersions.id, updated.currentVersionId))
          .limit(1);
        if (ver && ver.extractedText.trim()) {
          await indexDocumentVersion(db, deps.embeddings, deps.vectorStore, {
            organizationId: actor.organizationId,
            documentId: updated.id,
            versionId: ver.id,
            versionNumber: ver.versionNumber,
            departmentId: updated.departmentId,
            category: updated.category,
            title: updated.title,
            extractedText: ver.extractedText,
          }).catch((err: unknown) => {
            req.log.warn(
              { errName: err instanceof Error ? err.name : 'UnknownError' },
              'Document indexing skipped after approval',
            );
          });
        }
      }

      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: 'document.approved',
        resourceType: 'company_document',
        resourceId: updated.id,
        outcome: 'success',
      });

      return updated;
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/v1/documents/:id/archive',
    { schema: { tags: ['documents'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:retire', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid document ID.');
      const db = requireDatabase(deps.db);

      const [updated] = await db
        .update(companyDocuments)
        .set({ status: 'archived', archivedAt: new Date(), updatedAt: new Date() })
        .where(
          and(
            eq(companyDocuments.id, req.params.id),
            eq(companyDocuments.organizationId, actor.organizationId),
          ),
        )
        .returning();
      if (!updated) throw new ApiHttpError(404, 'NOT_FOUND', 'Document not found.');
      await deactivateKnowledgeSource(
        db,
        deps.vectorStore,
        actor.organizationId,
        'document',
        updated.id,
      ).catch(() => undefined);
      return updated;
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/v1/documents/:id/retry',
    { schema: { tags: ['documents'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:update', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid document ID.');
      const db = requireDatabase(deps.db);
      if (!deps.storage) throw new ApiHttpError(503, 'STORAGE_ERROR', 'Storage unavailable.');

      const [doc] = await db
        .select()
        .from(companyDocuments)
        .where(
          and(
            eq(companyDocuments.id, req.params.id),
            eq(companyDocuments.organizationId, actor.organizationId),
          ),
        )
        .limit(1);
      if (!doc || !doc.currentVersionId) throw new ApiHttpError(404, 'NOT_FOUND', 'Document not found.');

      const [ver] = await db
        .select()
        .from(documentVersions)
        .where(eq(documentVersions.id, doc.currentVersionId))
        .limit(1);
      if (!ver) throw new ApiHttpError(404, 'NOT_FOUND', 'Document version not found.');

      const data = await deps.storage.getObject(ver.objectKey, ver.storageDriver);
      const extractedText = await extractDocumentText(data, ver.mimeType, ver.originalFilename);
      const facts = { ...extractPolicyCandidatesFromText(extractedText, doc.category) };

      await db
        .update(documentVersions)
        .set({ extractedText, extractedFactsJson: facts, processingError: null, scanStatus: 'verified' })
        .where(eq(documentVersions.id, ver.id));

      const [updated] = await db
        .update(companyDocuments)
        .set({ status: 'pending_review', updatedAt: new Date() })
        .where(eq(companyDocuments.id, doc.id))
        .returning();

      return updated;
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/v1/documents/:id/reindex',
    { schema: { tags: ['documents'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:publish', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid document ID.');
      const db = requireDatabase(deps.db);

      const [doc] = await db
        .select()
        .from(companyDocuments)
        .where(
          and(
            eq(companyDocuments.id, req.params.id),
            eq(companyDocuments.organizationId, actor.organizationId),
          ),
        )
        .limit(1);
      if (!doc || !doc.currentVersionId) throw new ApiHttpError(404, 'NOT_FOUND', 'Document not found.');
      if (doc.status !== 'approved') {
        throw new ApiHttpError(
          400,
          'VALIDATION_ERROR',
          'Only approved company documents can be indexed as authoritative knowledge.',
        );
      }

      const [ver] = await db
        .select()
        .from(documentVersions)
        .where(eq(documentVersions.id, doc.currentVersionId))
        .limit(1);
      if (!ver || !ver.extractedText.trim()) {
        throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Document has no extracted text to index.');
      }

      return indexDocumentVersion(db, deps.embeddings, deps.vectorStore, {
        organizationId: actor.organizationId,
        documentId: doc.id,
        versionId: ver.id,
        versionNumber: ver.versionNumber,
        departmentId: doc.departmentId,
        category: doc.category,
        title: doc.title,
        extractedText: ver.extractedText,
      });
    },
  );

  app.delete<{ Params: { id: string } }>(
    '/api/v1/documents/:id',
    { schema: { tags: ['documents'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:retire', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid document ID.');
      const db = requireDatabase(deps.db);

      const [existing] = await db
        .select()
        .from(companyDocuments)
        .where(
          and(
            eq(companyDocuments.id, req.params.id),
            eq(companyDocuments.organizationId, actor.organizationId),
          ),
        )
        .limit(1);
      if (!existing) throw new ApiHttpError(404, 'NOT_FOUND', 'Document not found.');

      await deactivateKnowledgeSource(
        db,
        deps.vectorStore,
        actor.organizationId,
        'document',
        existing.id,
      ).catch(() => undefined);

      await db
        .update(companyDocuments)
        .set({ currentVersionId: null })
        .where(
          and(
            eq(companyDocuments.id, existing.id),
            eq(companyDocuments.organizationId, actor.organizationId),
          ),
        );

      await db
        .delete(documentVersions)
        .where(
          and(
            eq(documentVersions.documentId, existing.id),
            eq(documentVersions.organizationId, actor.organizationId),
          ),
        );

      await db
        .delete(companyDocuments)
        .where(
          and(
            eq(companyDocuments.id, existing.id),
            eq(companyDocuments.organizationId, actor.organizationId),
          ),
        );

      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: 'document.deleted',
        resourceType: 'document',
        resourceId: existing.id,
        outcome: 'success',
        metadata: { title: existing.title },
      });

      return { deleted: true, id: existing.id };
    },
  );
}
