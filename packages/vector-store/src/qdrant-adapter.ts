import { QdrantClient } from '@qdrant/js-client-rest';

export interface QdrantChunkPayload {
  organizationId: string;
  documentId: string;
  documentVersionId: string;
  chunkId: string;
  sourceType: 'document' | 'policy';
  documentTitle: string;
  documentCategory: string;
  sectionTitle: string | null;
  pageNumber: number | null;
  versionNumber: number;
  approvalStatus: 'approved' | 'active' | 'historical' | 'revoked';
  visibilityScope: 'org' | 'department' | 'admin_only';
  departmentId: string | null;
  contentHash: string;
  embeddingModelVersion: string;
  indexedAt: string;
  isActive: boolean;
  content: string;
}

export interface VectorUpsertPoint {
  id: string;
  vector: number[];
  payload: QdrantChunkPayload;
}

export interface VectorSearchParams {
  organizationId: string;
  queryVector: number[];
  topK?: number;
  minScore?: number;
  includeHistorical?: boolean;
  documentCategory?: string;
  documentId?: string;
  allowedDepartmentId?: string | null;
  allowAllDepartments?: boolean;
}

export interface VectorSearchHit {
  id: string;
  score: number;
  payload: QdrantChunkPayload;
}

export interface VectorStoreAdapter {
  readonly collectionName: string;
  readonly dimensions: number;
  healthCheck(): Promise<'ok' | 'degraded'>;
  ensureCollection(): Promise<void>;
  upsertChunksBatch(points: VectorUpsertPoint[]): Promise<void>;
  searchSemantic(params: VectorSearchParams): Promise<VectorSearchHit[]>;
  deleteByDocument(organizationId: string, documentId: string): Promise<void>;
  deleteByVersion(organizationId: string, documentVersionId: string): Promise<void>;
}

export interface QdrantStoreConfig {
  url: string;
  apiKey?: string;
  collectionName: string;
  dimensions: number;
  timeoutMs?: number;
  maxRetries?: number;
}

const PAYLOAD_INDEX_FIELDS: ReadonlyArray<{ field: string; schema: 'keyword' | 'bool' }> = [
  { field: 'organizationId', schema: 'keyword' },
  { field: 'documentId', schema: 'keyword' },
  { field: 'documentVersionId', schema: 'keyword' },
  { field: 'sourceType', schema: 'keyword' },
  { field: 'documentCategory', schema: 'keyword' },
  { field: 'approvalStatus', schema: 'keyword' },
  { field: 'visibilityScope', schema: 'keyword' },
  { field: 'departmentId', schema: 'keyword' },
  { field: 'contentHash', schema: 'keyword' },
  { field: 'isActive', schema: 'bool' },
];

async function withRetry<T>(fn: () => Promise<T>, maxRetries: number): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 150 * (attempt + 1)));
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Qdrant operation failed.');
}

/**
 * Pure Qdrant filter builder guaranteeing mandatory tenant isolation.
 * Throws if organizationId is empty.
 */
export function buildTenantSearchFilter(params: Omit<VectorSearchParams, 'queryVector' | 'topK' | 'minScore'>) {
  const orgId = params.organizationId.trim();
  if (!orgId) {
    throw new Error('organizationId is strictly required for Qdrant vector search.');
  }

  const must: Array<Record<string, unknown>> = [
    { key: 'organizationId', match: { value: orgId } },
  ];

  if (!params.includeHistorical) {
    must.push({ key: 'isActive', match: { value: true } });
    must.push({
      key: 'approvalStatus',
      match: { any: ['approved', 'active'] },
    });
  }

  if (params.documentCategory) {
    must.push({ key: 'documentCategory', match: { value: params.documentCategory } });
  }

  if (params.documentId) {
    must.push({ key: 'documentId', match: { value: params.documentId } });
  }

  if (!params.allowAllDepartments) {
    if (params.allowedDepartmentId) {
      must.push({
        should: [
          { key: 'visibilityScope', match: { value: 'org' } },
          { key: 'departmentId', match: { value: params.allowedDepartmentId } },
        ],
      });
    } else {
      must.push({ key: 'visibilityScope', match: { value: 'org' } });
    }
  }

  return { must };
}

export function createQdrantVectorStore(config: QdrantStoreConfig): VectorStoreAdapter {
  const maxRetries = config.maxRetries ?? 2;
  const client = new QdrantClient({
    url: config.url,
    timeout: config.timeoutMs ?? 10_000,
    ...(config.apiKey ? { apiKey: config.apiKey } : {}),
  });

  let initialized = false;

  const ensureCollection = async (): Promise<void> => {
    if (initialized) return;
    await withRetry(async () => {
      const existing = await client.collectionExists(config.collectionName);
      if (!existing.exists) {
        await client.createCollection(config.collectionName, {
          vectors: {
            size: config.dimensions,
            distance: 'Cosine',
          },
        });
      }
      for (const idx of PAYLOAD_INDEX_FIELDS) {
        try {
          await client.createPayloadIndex(config.collectionName, {
            field_name: idx.field,
            field_schema: idx.schema,
            wait: true,
          });
        } catch {
          // Index may already exist on Qdrant server
        }
      }
      initialized = true;
    }, maxRetries);
  };

  return {
    collectionName: config.collectionName,
    dimensions: config.dimensions,

    async healthCheck() {
      try {
        await client.getCollections();
        return 'ok';
      } catch {
        return 'degraded';
      }
    },

    ensureCollection,

    async upsertChunksBatch(points) {
      if (points.length === 0) return;
      await ensureCollection();
      for (const p of points) {
        if (p.vector.length !== config.dimensions) {
          throw new Error(
            `Vector dimension mismatch for chunk ${p.id}: expected ${config.dimensions}, got ${p.vector.length}.`,
          );
        }
        if (!p.payload.organizationId.trim()) {
          throw new Error(`Missing organizationId on chunk ${p.id}.`);
        }
      }

      await withRetry(
        () =>
          client.upsert(config.collectionName, {
            wait: true,
            points: points.map((p) => ({
              id: p.id,
              vector: p.vector,
              payload: p.payload as unknown as Record<string, unknown>,
            })),
          }),
        maxRetries,
      );
    },

    async searchSemantic(params) {
      await ensureCollection();
      const filter = buildTenantSearchFilter(params);
      const response = await withRetry(
        () =>
          client.query(config.collectionName, {
            query: params.queryVector,
            limit: params.topK ?? 6,
            score_threshold: params.minScore ?? 0.35,
            with_payload: true,
            filter: filter as never,
          }),
        maxRetries,
      );

      return response.points.map((hit) => ({
        id: String(hit.id),
        score: hit.score,
        payload: hit.payload as unknown as QdrantChunkPayload,
      }));
    },

    async deleteByDocument(organizationId, documentId) {
      await ensureCollection();
      await withRetry(
        () =>
          client.delete(config.collectionName, {
            wait: true,
            filter: {
              must: [
                { key: 'organizationId', match: { value: organizationId } },
                { key: 'documentId', match: { value: documentId } },
              ],
            },
          }),
        maxRetries,
      );
    },

    async deleteByVersion(organizationId, documentVersionId) {
      await ensureCollection();
      await withRetry(
        () =>
          client.delete(config.collectionName, {
            wait: true,
            filter: {
              must: [
                { key: 'organizationId', match: { value: organizationId } },
                { key: 'documentVersionId', match: { value: documentVersionId } },
              ],
            },
          }),
        maxRetries,
      );
    },
  };
}
