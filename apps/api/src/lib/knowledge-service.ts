import type {
  KnowledgeCitation,
  KnowledgeConflict,
  KnowledgeRetrievalMode,
  RoleKey,
} from '@meero/contracts';
import {
  and,
  companyDocuments,
  documentVersions,
  eq,
  knowledgeChunks,
  policies,
  policyVersions,
  sql,
  type MeeroDatabase,
} from '@meero/database';
import type { EmbeddingsAdapter } from '@meero/model-gateway';
import { chunkDocumentText } from './chunker.js';

export interface KnowledgeRetrievalParams {
  organizationId: string;
  query: string;
  actorRole: RoleKey;
  actorDepartmentId?: string;
  topK?: number;
  minSimilarity?: number;
}

export interface KnowledgeRetrievalResult {
  citations: KnowledgeCitation[];
  conflict: KnowledgeConflict | null;
  retrievalMode: KnowledgeRetrievalMode;
}

interface RawChunkRow {
  id: string;
  source_type: string;
  source_id: string;
  version_id: string;
  version_number: number;
  category: string;
  title: string;
  section_heading: string | null;
  page_number: number | null;
  content: string;
  score: number;
}

const ADMIN_ALL_DEPT_ROLES = new Set<RoleKey>([
  'org_owner',
  'org_admin',
  'policy_manager',
  'reviewer',
  'auditor',
  'demo_superuser',
]);

async function tryEmbedBatch(
  embeddings: EmbeddingsAdapter | undefined,
  texts: string[],
): Promise<Array<number[] | null>> {
  if (!embeddings || !embeddings.enabled || texts.length === 0) {
    return texts.map(() => null);
  }
  try {
    const vecs = await embeddings.embedBatch(texts);
    return vecs;
  } catch {
    return texts.map(() => null);
  }
}

export async function deactivateKnowledgeSource(
  db: MeeroDatabase,
  organizationId: string,
  sourceType: 'document' | 'policy',
  sourceId: string,
): Promise<void> {
  await db
    .update(knowledgeChunks)
    .set({ isActive: false })
    .where(
      and(
        eq(knowledgeChunks.organizationId, organizationId),
        eq(knowledgeChunks.sourceType, sourceType),
        eq(knowledgeChunks.sourceId, sourceId),
      ),
    );
}

export async function indexDocumentVersion(
  db: MeeroDatabase,
  embeddings: EmbeddingsAdapter | undefined,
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
): Promise<{ indexedChunks: number; embeddedChunks: number }> {
  await deactivateKnowledgeSource(db, params.organizationId, 'document', params.documentId);
  const chunks = chunkDocumentText(params.extractedText);
  if (chunks.length === 0) return { indexedChunks: 0, embeddedChunks: 0 };

  const embedInputs = chunks.map(
    (c) => `${params.title}\n${c.sectionHeading ?? ''}\n${c.content}`,
  );
  const vectors = await tryEmbedBatch(embeddings, embedInputs);
  let embeddedChunks = 0;

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    if (!chunk) continue;
    const vec = vectors[i] ?? null;
    if (vec) embeddedChunks++;

    await db.insert(knowledgeChunks).values({
      organizationId: params.organizationId,
      sourceType: 'document',
      sourceId: params.documentId,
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
      embedding: vec,
      isActive: true,
      metadataJson: { sourceType: 'document' },
    });
  }

  return { indexedChunks: chunks.length, embeddedChunks };
}

export async function indexPolicyVersion(
  db: MeeroDatabase,
  embeddings: EmbeddingsAdapter | undefined,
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
): Promise<{ indexedChunks: number; embeddedChunks: number }> {
  await deactivateKnowledgeSource(db, params.organizationId, 'policy', params.policyId);

  const rulesSummary = [
    '## Structured Policy Rules',
    typeof params.rulesJson.maxAutoApproveMinor === 'number'
      ? `- Auto-approve threshold: $${(params.rulesJson.maxAutoApproveMinor / 100).toFixed(2)} ${String(params.rulesJson.currencyCode ?? 'USD')}`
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

  const fullText = `${params.policyCode} — ${params.title}\n\n${params.contentMarkdown}\n\n${rulesSummary}`;
  const chunks = chunkDocumentText(fullText);
  if (chunks.length === 0) return { indexedChunks: 0, embeddedChunks: 0 };

  const embedInputs = chunks.map(
    (c) => `${params.policyCode} ${params.title}\n${c.sectionHeading ?? ''}\n${c.content}`,
  );
  const vectors = await tryEmbedBatch(embeddings, embedInputs);
  let embeddedChunks = 0;

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    if (!chunk) continue;
    const vec = vectors[i] ?? null;
    if (vec) embeddedChunks++;

    await db.insert(knowledgeChunks).values({
      organizationId: params.organizationId,
      sourceType: 'policy',
      sourceId: params.policyId,
      versionId: params.versionId,
      versionNumber: params.versionNumber,
      departmentId: params.departmentId,
      category: params.category,
      title: `${params.policyCode} — ${params.title}`,
      sectionHeading: chunk.sectionHeading,
      pageNumber: chunk.pageNumber,
      chunkIndex: chunk.chunkIndex,
      content: chunk.content,
      contentHash: chunk.contentHash,
      embedding: vec,
      isActive: true,
      metadataJson: { sourceType: 'policy', policyCode: params.policyCode },
    });
  }

  return { indexedChunks: chunks.length, embeddedChunks };
}

export async function reindexOrganizationKnowledge(
  db: MeeroDatabase,
  embeddings: EmbeddingsAdapter | undefined,
  organizationId: string,
): Promise<{ documentsIndexed: number; policiesIndexed: number; totalChunks: number; embeddedChunks: number }> {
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
    const res = await indexDocumentVersion(db, embeddings, {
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
    totalChunks += res.indexedChunks;
    embeddedChunks += res.embeddedChunks;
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
    const res = await indexPolicyVersion(db, embeddings, {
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
    totalChunks += res.indexedChunks;
    embeddedChunks += res.embeddedChunks;
  }

  return { documentsIndexed, policiesIndexed, totalChunks, embeddedChunks };
}

function detectNumericConflicts(citations: KnowledgeCitation[]): KnowledgeConflict | null {
  if (citations.length < 2) return null;
  const sourceThresholds = new Map<string, { citation: KnowledgeCitation; amounts: Set<string> }>();

  for (const cit of citations) {
    const matches = cit.snippet.match(/\$\s?\d+(?:,\d{3})*(?:\.\d{2})?/g) ?? [];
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

  const firstSameCategory = first.citation.category && first.citation.category === second.citation.category;
  if (!firstSameCategory) return null;

  const overlap = Array.from(first.amounts).some((a) => second.amounts.has(a));
  if (!overlap && first.amounts.size > 0 && second.amounts.size > 0) {
    return {
      summary: `Potential policy threshold conflict detected between "${first.citation.title}" (${Array.from(first.amounts).join(', ')}) and "${second.citation.title}" (${Array.from(second.amounts).join(', ')}). Confirm with a Policy Manager before acting.`,
      citations: [first.citation, second.citation],
    };
  }

  return null;
}

export async function retrieveKnowledge(
  db: MeeroDatabase,
  embeddings: EmbeddingsAdapter | undefined,
  params: KnowledgeRetrievalParams,
): Promise<KnowledgeRetrievalResult> {
  const topK = params.topK ?? 6;
  const minSimilarity = params.minSimilarity ?? 0.35;
  const restrictDept = !ADMIN_ALL_DEPT_ROLES.has(params.actorRole);

  const deptFilter = restrictDept
    ? params.actorDepartmentId
      ? sql`AND (department_id IS NULL OR department_id = ${params.actorDepartmentId}::uuid)`
      : sql`AND department_id IS NULL`
    : sql``;

  // 1. Attempt semantic vector search via pgvector cosine similarity
  let vectorRows: RawChunkRow[] = [];
  let queryVec: number[] | null = null;
  if (embeddings && embeddings.enabled) {
    try {
      queryVec = await embeddings.embedText(params.query);
    } catch {
      queryVec = null;
    }
  }

  if (queryVec && queryVec.length > 0) {
    const vecLiteral = `[${queryVec.join(',')}]`;
    const res = await db.execute(sql`
      SELECT
        id, source_type, source_id, version_id, version_number, category,
        title, section_heading, page_number, content,
        (1 - (embedding <=> ${vecLiteral}::vector))::float8 AS score
      FROM knowledge_chunks
      WHERE organization_id = ${params.organizationId}::uuid
        AND is_active = true
        AND embedding IS NOT NULL
        ${deptFilter}
        AND (1 - (embedding <=> ${vecLiteral}::vector)) >= ${minSimilarity}
      ORDER BY embedding <=> ${vecLiteral}::vector ASC
      LIMIT ${topK * 2}
    `);
    vectorRows = (res.rows ?? []) as unknown as RawChunkRow[];
  }

  // 2. Always run keyword full-text search (tsvector GIN)
  const ftsRes = await db.execute(sql`
    SELECT
      id, source_type, source_id, version_id, version_number, category,
      title, section_heading, page_number, content,
      ts_rank_cd(
        to_tsvector('english', title || ' ' || coalesce(section_heading, '') || ' ' || content),
        websearch_to_tsquery('english', ${params.query})
      )::float8 AS score
    FROM knowledge_chunks
    WHERE organization_id = ${params.organizationId}::uuid
      AND is_active = true
      ${deptFilter}
      AND to_tsvector('english', title || ' ' || coalesce(section_heading, '') || ' ' || content)
          @@ websearch_to_tsquery('english', ${params.query})
    ORDER BY score DESC
    LIMIT ${topK * 2}
  `);
  const ftsRows = (ftsRes.rows ?? []) as unknown as RawChunkRow[];

  // 3. Fallback ILIKE match for short/exact codes (e.g. POL-EXP-001) if FTS returned nothing
  let fallbackRows: RawChunkRow[] = [];
  if (vectorRows.length === 0 && ftsRows.length === 0) {
    const likePattern = `%${params.query.replace(/[%_]/g, '').trim()}%`;
    if (likePattern.length >= 4) {
      const fbRes = await db.execute(sql`
        SELECT
          id, source_type, source_id, version_id, version_number, category,
          title, section_heading, page_number, content,
          0.25::float8 AS score
        FROM knowledge_chunks
        WHERE organization_id = ${params.organizationId}::uuid
          AND is_active = true
          ${deptFilter}
          AND (title ILIKE ${likePattern} OR content ILIKE ${likePattern})
        LIMIT ${topK}
      `);
      fallbackRows = (fbRes.rows ?? []) as unknown as RawChunkRow[];
    }
  }

  // 4. Reciprocal Rank Fusion (RRF)
  const fused = new Map<
    string,
    { row: RawChunkRow; rrfScore: number; inVec: boolean; inFts: boolean }
  >();
  const K = 60;

  vectorRows.forEach((row, idx) => {
    const existing = fused.get(row.id);
    if (existing) {
      existing.rrfScore += 1 / (K + idx + 1);
      existing.inVec = true;
    } else {
      fused.set(row.id, { row, rrfScore: 1 / (K + idx + 1), inVec: true, inFts: false });
    }
  });

  [...ftsRows, ...fallbackRows].forEach((row, idx) => {
    const existing = fused.get(row.id);
    if (existing) {
      existing.rrfScore += 1 / (K + idx + 1);
      existing.inFts = true;
    } else {
      fused.set(row.id, { row, rrfScore: 1 / (K + idx + 1), inVec: false, inFts: true });
    }
  });

  const ranked = Array.from(fused.values())
    .sort((a, b) => b.rrfScore - a.rrfScore)
    .slice(0, topK);

  const citations: KnowledgeCitation[] = ranked.map((entry) => ({
    chunkId: entry.row.id,
    sourceType: entry.row.source_type === 'policy' ? 'policy' : 'document',
    sourceId: entry.row.source_id,
    versionId: entry.row.version_id,
    versionNumber: entry.row.version_number,
    title: entry.row.title,
    category: entry.row.category,
    ...(entry.row.section_heading ? { sectionHeading: entry.row.section_heading } : {}),
    ...(entry.row.page_number ? { pageNumber: entry.row.page_number } : {}),
    snippet: entry.row.content.slice(0, 600),
    score: Number(entry.rrfScore.toFixed(4)),
    matchType:
      entry.inVec && entry.inFts ? 'hybrid' : entry.inVec ? 'semantic' : 'keyword',
  }));

  const retrievalMode: KnowledgeRetrievalMode =
    citations.length === 0 ? 'none' : vectorRows.length > 0 ? 'hybrid' : 'keyword_only';

  return {
    citations,
    conflict: detectNumericConflicts(citations),
    retrievalMode,
  };
}
