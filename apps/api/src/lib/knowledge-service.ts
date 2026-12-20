import { randomUUID } from 'node:crypto';
import type {
  KnowledgeCitation,
  KnowledgeConflict,
  KnowledgeRetrievalMode,
  RoleKey,
} from '@meero/contracts';
import {
  and,
  companyDocuments,
  desc,
  documentIndexingState,
  documentVersions,
  eq,
  inArray,
  knowledgeChunks,
  policies,
  policyVersions,
  vectorSyncOutbox,
  type MeeroDatabase,
} from '@meero/database';
import type { EmbeddingsAdapter } from '@meero/model-gateway';
import type { VectorStoreAdapter, VectorUpsertPoint } from '@meero/vector-store';
import { chunkDocumentText } from './chunker.js';

export interface KnowledgeRetrievalParams {
  organizationId: string;
  query: string;
  actorRole: RoleKey;
  actorDepartmentId?: string;
  topK?: number;
  minSimilarity?: number;
  includeHistorical?: boolean;
  applicablePolicyVersionIds?: readonly string[];
}

export interface KnowledgeRetrievalResult {
  citations: KnowledgeCitation[];
  conflict: KnowledgeConflict | null;
  retrievalMode: KnowledgeRetrievalMode;
}

export interface IndexingResult {
  status: 'indexed' | 'failed';
  indexedChunkCount: number;
  embeddedChunkCount: number;
  error?: string;
}

const ADMIN_ALL_DEPT_ROLES = new Set<RoleKey>([
  'org_owner',
  'org_admin',
  'policy_manager',
  'reviewer',
  'auditor',
  'demo_superuser',
]);

async function upsertIndexingState(
  db: MeeroDatabase,
  params: {
    organizationId: string;
    sourceType: 'document' | 'policy';
    sourceId: string;
    versionId: string;
    status: 'pending' | 'indexing' | 'indexed' | 'failed';
    indexedChunkCount: number;
    embeddedChunkCount: number;
    lastError?: string | null;
  },
): Promise<void> {
  const [existing] = await db
    .select()
    .from(documentIndexingState)
    .where(
      and(
        eq(documentIndexingState.organizationId, params.organizationId),
        eq(documentIndexingState.sourceType, params.sourceType),
        eq(documentIndexingState.sourceId, params.sourceId),
      ),
    )
    .limit(1);

  if (existing) {
    await db
      .update(documentIndexingState)
      .set({
        versionId: params.versionId,
        status: params.status,
        indexedChunkCount: params.indexedChunkCount,
        embeddedChunkCount: params.embeddedChunkCount,
        lastIndexedAt: params.status === 'indexed' ? new Date() : existing.lastIndexedAt,
        lastError: params.lastError ?? null,
        retryCount: params.status === 'failed' ? existing.retryCount + 1 : existing.retryCount,
        updatedAt: new Date(),
      })
      .where(eq(documentIndexingState.id, existing.id));
    return;
  }

  await db.insert(documentIndexingState).values({
    organizationId: params.organizationId,
    sourceType: params.sourceType,
    sourceId: params.sourceId,
    versionId: params.versionId,
    status: params.status,
    indexedChunkCount: params.indexedChunkCount,
    embeddedChunkCount: params.embeddedChunkCount,
    lastIndexedAt: params.status === 'indexed' ? new Date() : null,
    lastError: params.lastError ?? null,
    retryCount: params.status === 'failed' ? 1 : 0,
  });
}

async function enqueueOutboxEvent(
  db: MeeroDatabase,
  params: {
    organizationId: string;
    eventType: 'upsert_version' | 'delete_document' | 'deactivate_version';
    sourceType: 'document' | 'policy';
    sourceId: string;
    versionId?: string;
  },
): Promise<string> {
  const [row] = await db
    .insert(vectorSyncOutbox)
    .values({
      organizationId: params.organizationId,
      eventType: params.eventType,
      sourceType: params.sourceType,
      sourceId: params.sourceId,
      versionId: params.versionId ?? null,
      status: 'pending',
    })
    .returning();
  return row?.id ?? '';
}

export async function deactivateKnowledgeSource(
  db: MeeroDatabase,
  vectorStore: VectorStoreAdapter | undefined,
  organizationId: string,
  sourceType: 'document' | 'policy',
  sourceId: string,
): Promise<void> {
  const outboxId = await enqueueOutboxEvent(db, {
    organizationId,
    eventType: 'delete_document',
    sourceType,
    sourceId,
  });

  await db
    .update(knowledgeChunks)
    .set({ isActive: false, approvalStatus: 'revoked' })
    .where(
      and(
        eq(knowledgeChunks.organizationId, organizationId),
        eq(knowledgeChunks.sourceType, sourceType),
        eq(knowledgeChunks.sourceId, sourceId),
      ),
    );

  if (vectorStore) {
    try {
      await vectorStore.deleteByDocument(organizationId, sourceId);
      if (outboxId) {
        await db
          .update(vectorSyncOutbox)
          .set({ status: 'completed', processedAt: new Date() })
          .where(eq(vectorSyncOutbox.id, outboxId));
      }
    } catch (err: unknown) {
      if (outboxId) {
        await db
          .update(vectorSyncOutbox)
          .set({
            status: 'failed',
            attempts: 1,
            lastError: err instanceof Error ? err.message : 'Qdrant delete failed',
          })
          .where(eq(vectorSyncOutbox.id, outboxId));
      }
    }
  }
}

async function indexSourceVersion(
  db: MeeroDatabase,
  embeddings: EmbeddingsAdapter | undefined,
  vectorStore: VectorStoreAdapter | undefined,
  params: {
    organizationId: string;
    sourceType: 'document' | 'policy';
    sourceId: string;
    versionId: string;
    versionNumber: number;
    departmentId: string | null;
    category: string;
    title: string;
    text: string;
    approvalStatus: 'approved' | 'active';
    chunkSize?: number;
    chunkOverlap?: number;
  },
): Promise<IndexingResult> {
  const outboxId = await enqueueOutboxEvent(db, {
    organizationId: params.organizationId,
    eventType: 'upsert_version',
    sourceType: params.sourceType,
    sourceId: params.sourceId,
    versionId: params.versionId,
  });

  await upsertIndexingState(db, {
    organizationId: params.organizationId,
    sourceType: params.sourceType,
    sourceId: params.sourceId,
    versionId: params.versionId,
    status: 'indexing',
    indexedChunkCount: 0,
    embeddedChunkCount: 0,
  });

  try {
    // Mark prior chunks inactive (historical) in Postgres
    await db
      .update(knowledgeChunks)
      .set({ isActive: false, approvalStatus: 'historical' })
      .where(
        and(
          eq(knowledgeChunks.organizationId, params.organizationId),
          eq(knowledgeChunks.sourceType, params.sourceType),
          eq(knowledgeChunks.sourceId, params.sourceId),
        ),
      );

    // Clear old vectors in Qdrant so stale chunks never reappear
    if (vectorStore) {
      await vectorStore.deleteByDocument(params.organizationId, params.sourceId);
    }

    const chunks = chunkDocumentText(params.text, {
      maxChars: params.chunkSize ?? 750,
      overlapChars: params.chunkOverlap ?? 100,
    });
    if (chunks.length === 0) {
      await upsertIndexingState(db, {
        organizationId: params.organizationId,
        sourceType: params.sourceType,
        sourceId: params.sourceId,
        versionId: params.versionId,
        status: 'indexed',
        indexedChunkCount: 0,
        embeddedChunkCount: 0,
      });
      return { status: 'indexed', indexedChunkCount: 0, embeddedChunkCount: 0 };
    }

    const visibilityScope: 'org' | 'department' = params.departmentId ? 'department' : 'org';
    const nowIso = new Date().toISOString();
    let vectors: Array<number[] | null> = chunks.map(() => null);
    let embeddedCount = 0;

    if (embeddings && embeddings.enabled) {
      try {
        const inputs = chunks.map((c) => `${params.title}\n${c.sectionHeading ?? ''}\n${c.content}`);
        vectors = await embeddings.embedBatch(inputs);
      } catch {
        vectors = chunks.map(() => null);
      }
    }

    const pointsToUpsert: VectorUpsertPoint[] = [];

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      if (!chunk) continue;
      const chunkId = randomUUID();
      const vec = vectors[i] ?? null;
      if (vec) embeddedCount++;

      await db.insert(knowledgeChunks).values({
        id: chunkId,
        organizationId: params.organizationId,
        sourceType: params.sourceType,
        sourceId: params.sourceId,
        versionId: params.versionId,
        versionNumber: params.versionNumber,
        departmentId: params.departmentId,
        category: params.category,
        title: params.title,
        sectionHeading: chunk.sectionHeading,
        pageNumber: chunk.pageNumber,
        chunkIndex: chunk.chunkIndex,
        content: chunk.content,
        contentHash: chunk.contentHash,
        approvalStatus: params.approvalStatus,
        visibilityScope,
        embeddingModelVersion: vec && embeddings ? embeddings.modelName : null,
        indexedAt: new Date(nowIso),
        isActive: true,
        metadataJson: { sourceType: params.sourceType },
      });

      if (vec && vectorStore) {
        pointsToUpsert.push({
          id: chunkId,
          vector: vec,
          payload: {
            organizationId: params.organizationId,
            documentId: params.sourceId,
            documentVersionId: params.versionId,
            chunkId,
            sourceType: params.sourceType,
            documentTitle: params.title,
            documentCategory: params.category,
            sectionTitle: chunk.sectionHeading,
            pageNumber: chunk.pageNumber,
            versionNumber: params.versionNumber,
            approvalStatus: params.approvalStatus,
            visibilityScope,
            departmentId: params.departmentId,
            contentHash: chunk.contentHash,
            embeddingModelVersion: embeddings?.modelName ?? 'gemini-embedding-2',
            indexedAt: nowIso,
            isActive: true,
            content: chunk.content,
          },
        });
      }
    }

    if (vectorStore && pointsToUpsert.length > 0) {
      await vectorStore.upsertChunksBatch(pointsToUpsert);
    }

    await upsertIndexingState(db, {
      organizationId: params.organizationId,
      sourceType: params.sourceType,
      sourceId: params.sourceId,
      versionId: params.versionId,
      status: 'indexed',
      indexedChunkCount: chunks.length,
      embeddedChunkCount: embeddedCount,
    });

    if (outboxId) {
      await db
        .update(vectorSyncOutbox)
        .set({ status: 'completed', processedAt: new Date() })
        .where(eq(vectorSyncOutbox.id, outboxId));
    }

    return {
      status: 'indexed',
      indexedChunkCount: chunks.length,
      embeddedChunkCount: embeddedCount,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Indexing failed.';
    await upsertIndexingState(db, {
      organizationId: params.organizationId,
      sourceType: params.sourceType,
      sourceId: params.sourceId,
      versionId: params.versionId,
      status: 'failed',
      indexedChunkCount: 0,
      embeddedChunkCount: 0,
      lastError: message,
    });
    if (outboxId) {
      await db
        .update(vectorSyncOutbox)
        .set({ status: 'failed', attempts: 1, lastError: message })
        .where(eq(vectorSyncOutbox.id, outboxId));
    }
    return { status: 'failed', indexedChunkCount: 0, embeddedChunkCount: 0, error: message };
  }
}

export function indexDocumentVersion(
  db: MeeroDatabase,
  embeddings: EmbeddingsAdapter | undefined,
  vectorStore: VectorStoreAdapter | undefined,
  params: {
    organizationId: string;
    documentId: string;
    versionId: string;
    versionNumber: number;
    departmentId: string | null;
    category: string;
    title: string;
    extractedText: string;
  },
): Promise<IndexingResult> {
  return indexSourceVersion(db, embeddings, vectorStore, {
    organizationId: params.organizationId,
    sourceType: 'document',
    sourceId: params.documentId,
    versionId: params.versionId,
    versionNumber: params.versionNumber,
    departmentId: params.departmentId,
    category: params.category,
    title: params.title,
    text: params.extractedText,
    approvalStatus: 'approved',
  });
}

export function indexPolicyVersion(
  db: MeeroDatabase,
  embeddings: EmbeddingsAdapter | undefined,
  vectorStore: VectorStoreAdapter | undefined,
  params: {
    organizationId: string;
    policyId: string;
    versionId: string;
    versionNumber: number;
    departmentId: string | null;
    category: string;
    policyCode: string;
    title: string;
    contentMarkdown: string;
    rulesJson: Record<string, unknown>;
  },
): Promise<IndexingResult> {
  const currencyCode = String(params.rulesJson.currencyCode ?? 'USD').toUpperCase();
  const currencyPrefix = currencyCode === 'INR' ? '₹' : currencyCode === 'USD' ? '$' : '';
  const rulesSummary = [
    '## Structured Policy Rules',
    typeof params.rulesJson.maxAutoApproveMinor === 'number'
      ? `- Auto-approve threshold: ${currencyPrefix}${(params.rulesJson.maxAutoApproveMinor / 100).toFixed(2)} ${currencyCode}`
      : '',
    typeof params.rulesJson.requiresReceipt === 'boolean'
      ? `- Itemized receipt required: ${params.rulesJson.requiresReceipt ? 'Yes' : 'No'}`
      : '',
    typeof params.rulesJson.allowExceptions === 'boolean'
      ? `- Authorized exceptions allowed: ${params.rulesJson.allowExceptions ? 'Yes' : 'No'}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  return indexSourceVersion(db, embeddings, vectorStore, {
    organizationId: params.organizationId,
    sourceType: 'policy',
    sourceId: params.policyId,
    versionId: params.versionId,
    versionNumber: params.versionNumber,
    departmentId: params.departmentId,
    category: params.category,
    title: `${params.policyCode} — ${params.title}`,
    text: `${params.policyCode} — ${params.title}\n\n${params.contentMarkdown}\n\n${rulesSummary}`,
    approvalStatus: 'active',
  });
}

export async function reindexOrganizationKnowledge(
  db: MeeroDatabase,
  embeddings: EmbeddingsAdapter | undefined,
  vectorStore: VectorStoreAdapter | undefined,
  organizationId: string,
): Promise<{
  documentsIndexed: number;
  policiesIndexed: number;
  totalChunks: number;
  embeddedChunks: number;
}> {
  let documentsIndexed = 0;
  let policiesIndexed = 0;
  let totalChunks = 0;
  let embeddedChunks = 0;

  const docs = await db
    .select()
    .from(companyDocuments)
    .where(and(eq(companyDocuments.organizationId, organizationId), eq(companyDocuments.status, 'approved')));

  for (const doc of docs) {
    if (!doc.currentVersionId) continue;
    const [ver] = await db
      .select()
      .from(documentVersions)
      .where(eq(documentVersions.id, doc.currentVersionId))
      .limit(1);
    if (!ver || !ver.extractedText.trim()) continue;
    const res = await indexDocumentVersion(db, embeddings, vectorStore, {
      organizationId,
      documentId: doc.id,
      versionId: ver.id,
      versionNumber: ver.versionNumber,
      departmentId: doc.departmentId,
      category: doc.category,
      title: doc.title,
      extractedText: ver.extractedText,
    });
    documentsIndexed++;
    totalChunks += res.indexedChunkCount;
    embeddedChunks += res.embeddedChunkCount;
  }

  const pols = await db
    .select()
    .from(policies)
    .where(and(eq(policies.organizationId, organizationId), eq(policies.status, 'active')));

  for (const pol of pols) {
    if (!pol.activeVersionId) continue;
    const [ver] = await db
      .select()
      .from(policyVersions)
      .where(eq(policyVersions.id, pol.activeVersionId))
      .limit(1);
    if (!ver) continue;
    const res = await indexPolicyVersion(db, embeddings, vectorStore, {
      organizationId,
      policyId: pol.id,
      versionId: ver.id,
      versionNumber: ver.versionNumber,
      departmentId: pol.departmentId,
      category: pol.category,
      policyCode: pol.code,
      title: pol.title,
      contentMarkdown: ver.contentMarkdown,
      rulesJson: ver.rulesJson,
    });
    policiesIndexed++;
    totalChunks += res.indexedChunkCount;
    embeddedChunks += res.embeddedChunkCount;
  }

  return { documentsIndexed, policiesIndexed, totalChunks, embeddedChunks };
}

function detectNumericConflicts(citations: KnowledgeCitation[]): KnowledgeConflict | null {
  if (citations.length < 2) return null;
  const sourceThresholds = new Map<string, { citation: KnowledgeCitation; amounts: Set<string> }>();

  for (const cit of citations) {
    const matches = cit.snippet.match(/(\$|₹)\s?\d+(?:,\d{3})*(?:\.\d{2})?/g) ?? [];
    if (matches.length === 0) continue;
    const key = `${cit.sourceType}:${cit.sourceId}`;
    const existing = sourceThresholds.get(key) ?? { citation: cit, amounts: new Set<string>() };
    for (const m of matches) existing.amounts.add(m.replace(/\s+/g, '').replace(/\.00$/, ''));
    sourceThresholds.set(key, existing);
  }

  const entries = Array.from(sourceThresholds.values());
  if (entries.length < 2) return null;
  const first = entries[0];
  const second = entries[1];
  if (!first || !second) return null;
  if (!first.citation.category || first.citation.category !== second.citation.category) return null;

  const overlap = Array.from(first.amounts).some((a) => second.amounts.has(a));
  if (!overlap && first.amounts.size > 0 && second.amounts.size > 0) {
    return {
      summary: `Potential threshold conflict between "${first.citation.title}" (${Array.from(first.amounts).join(', ')}) and "${second.citation.title}" (${Array.from(second.amounts).join(', ')}). Confirm with a Policy Manager.`,
      citations: [first.citation, second.citation],
    };
  }
  return null;
}

/**
 * Retrieves relevant chunks from Qdrant (with mandatory orgId filter),
 * REVALIDATES every hit against authoritative PostgreSQL tables,
 * and falls back cleanly to Postgres keyword matching if Qdrant/embeddings are unavailable.
 */
export async function retrieveKnowledge(
  db: MeeroDatabase,
  embeddings: EmbeddingsAdapter | undefined,
  vectorStore: VectorStoreAdapter | undefined,
  params: KnowledgeRetrievalParams,
): Promise<KnowledgeRetrievalResult> {
  const topK = params.topK ?? 6;
  const allowAllDepts = ADMIN_ALL_DEPT_ROLES.has(params.actorRole);

  let qdrantHits: Array<{
    chunkId: string;
    sourceType: 'document' | 'policy';
    sourceId: string;
    versionId: string;
    score: number;
  }> = [];

  if (vectorStore && embeddings && embeddings.enabled) {
    try {
      const qVec = await embeddings.embedText(params.query);
      const rawHits = await vectorStore.searchSemantic({
        organizationId: params.organizationId,
        queryVector: qVec,
        topK: topK * 2,
        minScore: params.minSimilarity ?? 0.35,
        includeHistorical: Boolean(params.includeHistorical),
        allowAllDepartments: allowAllDepts,
        allowedDepartmentId: params.actorDepartmentId ?? null,
      });
      qdrantHits = rawHits.map((h) => ({
        chunkId: h.payload.chunkId,
        sourceType: h.payload.sourceType,
        sourceId: h.payload.documentId,
        versionId: h.payload.documentVersionId,
        score: h.score,
      }));
    } catch {
      qdrantHits = [];
    }
  }

  // Revalidate Qdrant hits against authoritative PostgreSQL rows
  const citations: KnowledgeCitation[] = [];
  if (qdrantHits.length > 0) {
    const chunkIds = qdrantHits.map((h) => h.chunkId);
    const dbChunks = await db
      .select()
      .from(knowledgeChunks)
      .where(
        and(
          eq(knowledgeChunks.organizationId, params.organizationId),
          inArray(knowledgeChunks.id, chunkIds),
          ...(params.includeHistorical ? [] : [eq(knowledgeChunks.isActive, true)]),
        ),
      );

    for (const hit of qdrantHits) {
      const row = dbChunks.find((c) => c.id === hit.chunkId);
      if (!row) continue;
      if (
        row.sourceType === 'policy' &&
        !params.includeHistorical &&
        (!params.applicablePolicyVersionIds || !params.applicablePolicyVersionIds.includes(row.versionId))
      ) {
        continue;
      }
      if (!allowAllDepts && row.visibilityScope === 'department' && row.departmentId !== params.actorDepartmentId) {
        continue;
      }
      citations.push({
        chunkId: row.id,
        sourceType: row.sourceType === 'policy' ? 'policy' : 'document',
        sourceId: row.sourceId,
        versionId: row.versionId,
        versionNumber: row.versionNumber,
        title: row.title,
        category: row.category,
        ...(row.sectionHeading ? { sectionHeading: row.sectionHeading } : {}),
        ...(row.pageNumber ? { pageNumber: row.pageNumber } : {}),
        approvalStatus: row.approvalStatus,
        isHistorical: !row.isActive,
        snippet: row.content.slice(0, 600),
        score: Number(hit.score.toFixed(4)),
        matchType: 'semantic',
      });
    }
  }

  // PostgreSQL keyword fallback / hybrid enrichment
  if (citations.length < topK) {
    const allActive = await db
      .select()
      .from(knowledgeChunks)
      .where(
        and(
          eq(knowledgeChunks.organizationId, params.organizationId),
          ...(params.includeHistorical ? [] : [eq(knowledgeChunks.isActive, true)]),
        ),
      )
      .orderBy(desc(knowledgeChunks.createdAt))
      .limit(100);

    const terms = params.query
      .toLowerCase()
      .split(/\W+/)
      .filter((t) => t.length >= 3);

    const existingIds = new Set(citations.map((c) => c.chunkId));
    const scored = allActive
      .filter((r) => !existingIds.has(r.id))
      .filter(
        (r) =>
          (r.sourceType !== 'policy' ||
            params.includeHistorical ||
            Boolean(params.applicablePolicyVersionIds?.includes(r.versionId))) &&
          (allowAllDepts ||
            r.visibilityScope === 'org' ||
            r.departmentId === params.actorDepartmentId),
      )
      .map((r) => {
        const hay = `${r.title} ${r.sectionHeading ?? ''} ${r.content}`.toLowerCase();
        const hits = terms.filter((t) => hay.includes(t)).length;
        return { row: r, score: terms.length > 0 ? hits / terms.length : 0 };
      })
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK - citations.length);

    for (const s of scored) {
      citations.push({
        chunkId: s.row.id,
        sourceType: s.row.sourceType === 'policy' ? 'policy' : 'document',
        sourceId: s.row.sourceId,
        versionId: s.row.versionId,
        versionNumber: s.row.versionNumber,
        title: s.row.title,
        category: s.row.category,
        ...(s.row.sectionHeading ? { sectionHeading: s.row.sectionHeading } : {}),
        ...(s.row.pageNumber ? { pageNumber: s.row.pageNumber } : {}),
        approvalStatus: s.row.approvalStatus,
        isHistorical: !s.row.isActive,
        snippet: s.row.content.slice(0, 600),
        score: Number(s.score.toFixed(4)),
        matchType: 'keyword',
      });
    }
  }

  const hasSemantic = citations.some((c) => c.matchType === 'semantic');
  const hasKeyword = citations.some((c) => c.matchType === 'keyword');
  const retrievalMode: KnowledgeRetrievalMode =
    citations.length === 0
      ? 'none'
      : hasSemantic && hasKeyword
        ? 'qdrant_hybrid'
        : hasSemantic
          ? 'qdrant_semantic'
          : 'postgres_keyword';

  return {
    citations: citations.slice(0, topK),
    conflict: detectNumericConflicts(citations),
    retrievalMode,
  };
}
