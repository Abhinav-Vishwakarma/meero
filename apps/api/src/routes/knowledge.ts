import { z } from 'zod';
import type { MeeroFastifyApp } from '../app.js';
import { requireDatabase } from '../lib/audit.js';
import { reindexOrganizationKnowledge, retrieveKnowledge } from '../lib/knowledge-service.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import type { AppDependencies } from '../types.js';

const SearchQuerySchema = z.object({
  q: z.string().min(1).max(1000),
  topK: z.coerce.number().int().min(1).max(20).optional(),
  includeHistorical: z.coerce.boolean().optional(),
});

export function registerKnowledgeRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get('/api/v1/knowledge/search', { schema: { tags: ['knowledge'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'policy:read', actor.organizationId, actor.isDemoOrg);
    const db = requireDatabase(deps.db);
    const parsed = SearchQuerySchema.parse(req.query);

    return retrieveKnowledge(db, deps.embeddings, deps.vectorStore, {
      organizationId: actor.organizationId,
      query: parsed.q,
      actorRole: actor.role,
      ...(actor.departmentId ? { actorDepartmentId: actor.departmentId } : {}),
      topK: parsed.topK ?? deps.ragTopK ?? 6,
      minSimilarity: deps.ragMinSimilarity ?? 0.35,
      includeHistorical: Boolean(parsed.includeHistorical),
    });
  });

  app.post('/api/v1/knowledge/reindex', { schema: { tags: ['knowledge'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'policy:publish', actor.organizationId, actor.isDemoOrg);
    const db = requireDatabase(deps.db);

    const result = await reindexOrganizationKnowledge(
      db,
      deps.embeddings,
      deps.vectorStore,
      actor.organizationId,
    );
    return {
      ok: true,
      vectorStore: deps.vectorStore ? 'qdrant' : 'disabled',
      collection: deps.vectorStore?.collectionName ?? null,
      embeddingsEnabled: Boolean(deps.embeddings?.enabled),
      embeddingModel: deps.embeddings?.modelName ?? null,
      ...result,
    };
  });
}
