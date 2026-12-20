import path from 'node:path';
import { createCacheClient } from '@meero/cache';
import { ApiEnvSchema, parseEnv } from '@meero/config';
import { createDatabaseClient, sql } from '@meero/database';
import { evaluateDecisionRequest } from '@meero/decision-engine';
import { RunEventHub } from '@meero/events';
import { verifyClerkSessionToken } from '@meero/identity';
import {
  buildMeeroSemanticQuestions,
  createConversationalResponder,
  createGeminiDecisionsAdapter,
  createGeminiEmbeddingsAdapter,
  mapAnswersToAdvisorySignals,
} from '@meero/model-gateway';
import { createLogger, MetricsCollector } from '@meero/observability';
import { createBlompStorageAdapter, createLocalDevStorageAdapter } from '@meero/storage';
import { createQdrantVectorStore } from '@meero/vector-store';
import { buildApp } from './app.js';
import { createManagedStorageService } from './lib/storage-service.js';
import { resolveDbClerkActor } from './plugins/auth.js';
import { InMemoryRateLimiter } from './plugins/rate-limit.js';

async function start() {
  const env = parseEnv(ApiEnvSchema, process.env, 'API environment');
  const logger = createLogger({ level: env.LOG_LEVEL, name: 'meero-api' });
  const metrics = new MetricsCollector();
  const eventHub = new RunEventHub();

  const { db, close: closeDb } = createDatabaseClient({
    driver: env.DB_DRIVER,
    url: env.DATABASE_URL,
  });

  const cache =
    env.CACHE_DRIVER === 'upstash' && env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN
      ? createCacheClient({
          driver: 'upstash',
          upstashUrl: env.UPSTASH_REDIS_REST_URL,
          upstashToken: env.UPSTASH_REDIS_REST_TOKEN,
        })
      : createCacheClient({
          driver: 'local',
          redisUrl: env.REDIS_URL ?? 'redis://localhost:6379',
        });

  const blompAdapter = createBlompStorageAdapter({
    endpoint: env.BLOMP_ENDPOINT,
    region: env.BLOMP_REGION,
    bucket: env.BLOMP_BUCKET,
    accessKeyId: env.BLOMP_ACCESS_KEY_ID,
    secretAccessKey: env.BLOMP_SECRET_ACCESS_KEY,
    forcePathStyle: env.BLOMP_FORCE_PATH_STYLE,
  });

  const storage = createManagedStorageService({
    primary: blompAdapter,
    ...(env.NODE_ENV !== 'production'
      ? {
          localDevFallback: createLocalDevStorageAdapter(
            path.resolve(process.cwd(), '.meero-private-storage'),
          ),
        }
      : {}),
    logger,
    allowLocalFallback: env.NODE_ENV !== 'production',
  });

  const enableSwagger = env.ENABLE_SWAGGER_UI ?? env.NODE_ENV !== 'production';
  const corsAllowedOrigins = env.CORS_ALLOWED_ORIGINS
    ? env.CORS_ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
    : [env.APP_URL, 'http://localhost:3000', 'http://127.0.0.1:3000'];

  const decisionsAdapter = createGeminiDecisionsAdapter({
    enabled: env.ENABLE_DECISIONS_API,
    apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY,
    modelName: env.DECISIONS_MODEL,
    timeoutMs: env.DECISIONS_TIMEOUT_MS,
    maxRetries: env.DECISIONS_MAX_RETRIES,
    minConfidence: env.DECISIONS_MIN_CONFIDENCE,
    deceptionThreshold: env.DECISIONS_DECEPTION_THRESHOLD,
    ...(env.DECISIONS_API_ENDPOINT ? { endpoint: env.DECISIONS_API_ENDPOINT } : {}),
    ...(env.DECISIONS_DAILY_QUOTA !== undefined ? { dailyQuota: env.DECISIONS_DAILY_QUOTA } : {}),
    onUsage: (u) => metrics.recordModelUsage(u),
  });

  const embeddings = createGeminiEmbeddingsAdapter({
    enabled: env.ENABLE_EMBEDDINGS,
    apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY,
    modelName: env.EMBEDDING_MODEL,
    dimensions: env.EMBEDDING_DIMENSIONS,
    onUsage: (u) => metrics.recordModelUsage(u),
  });

  const chatResponder = createConversationalResponder({
    geminiApiKey: env.GOOGLE_GENERATIVE_AI_API_KEY,
    groqApiKey: env.GROQ_API_KEY,
    primaryModel: env.AI_PRIMARY_MODEL,
    onUsage: (u) => metrics.recordModelUsage(u),
  });

  const vectorStore = env.ENABLE_QDRANT
    ? createQdrantVectorStore({
        url: env.QDRANT_URL,
        collectionName: env.QDRANT_COLLECTION,
        dimensions: env.EMBEDDING_DIMENSIONS,
        timeoutMs: env.QDRANT_TIMEOUT_MS,
        ...(env.QDRANT_API_KEY ? { apiKey: env.QDRANT_API_KEY } : {}),
      })
    : undefined;

  const app = await buildApp({
    logger,
    metrics,
    eventHub,
    enableSwagger,
    corsAllowedOrigins,
    rateLimiter: new InMemoryRateLimiter(),
    db,
    cache,
    storage,
    embeddings,
    ...(vectorStore ? { vectorStore } : {}),
    chatResponder,
    ragTopK: env.RAG_TOP_K,
    ragMinSimilarity: env.RAG_MIN_SIMILARITY,
    enableDemoWorkspace: env.ENABLE_DEMO_WORKSPACE,
    demoOrgSlug: 'meero-demo',
    verifyToken: (token) =>
      verifyClerkSessionToken(token, {
        secretKey: env.CLERK_SECRET_KEY,
        issuer: env.CLERK_ISSUER,
      }),
    resolveActor: (identity) => resolveDbClerkActor(db, identity.clerkUserId),
    evaluateDecision: evaluateDecisionRequest,
    ...(env.ENABLE_DECISIONS_API
      ? {
          evaluateSemanticSignals: async (context: string) => {
            const batch = await decisionsAdapter.evaluateBatch({
              context,
              questions: buildMeeroSemanticQuestions(),
            });
            const signals = mapAnswersToAdvisorySignals({
              modelName: batch.usage.modelName,
              answers: batch.answers,
              minConfidence: env.DECISIONS_MIN_CONFIDENCE,
              deceptionEscalateThreshold: env.DECISIONS_DECEPTION_THRESHOLD,
            });
            return { signals, usage: batch.usage };
          },
        }
      : {}),
    checkReadiness: async () => {
      let dbStatus: 'ok' | 'degraded' = 'ok';
      let cacheStatus: 'ok' | 'degraded' = 'ok';
      try {
        await db.execute(sql`SELECT 1`);
      } catch {
        dbStatus = 'degraded';
      }
      try {
        await cache.ping();
      } catch {
        cacheStatus = 'degraded';
      }
      const qdrantStatus: 'ok' | 'degraded' | 'disabled' = vectorStore
        ? await vectorStore.healthCheck()
        : 'disabled';
      return { db: dbStatus, cache: cacheStatus, qdrant: qdrantStatus };
    },
  });

  const close = async () => {
    await app.close();
    await cache.disconnect();
    await closeDb();
    process.exit(0);
  };
  process.on('SIGINT', () => void close());
  process.on('SIGTERM', () => void close());

  await app.listen({ port: env.PORT, host: '0.0.0.0' });

  const safeHost = (rawUrl?: string): string => {
    if (!rawUrl) return 'not-set';
    try {
      return new URL(rawUrl).host;
    } catch {
      return 'configured';
    }
  };

  console.log(
    [
      '',
      `=== Meero API Ready (http://localhost:${env.PORT}) ===`,
      `  DB      : driver=${env.DB_DRIVER} (${safeHost(env.DATABASE_URL)})`,
      `  Cache   : driver=${env.CACHE_DRIVER} (${safeHost(env.CACHE_DRIVER === 'upstash' ? env.UPSTASH_REDIS_REST_URL : (env.REDIS_URL ?? 'redis://localhost:6379'))})`,
      `  Storage : primary=blomp (${env.BLOMP_BUCKET ? `bucket=${env.BLOMP_BUCKET}` : 'not-set'})${env.NODE_ENV !== 'production' ? ' + local-dev fallback' : ''}`,
      `  Qdrant  : ${env.ENABLE_QDRANT ? `enabled (${safeHost(env.QDRANT_URL)}, collection=${env.QDRANT_COLLECTION})` : 'disabled'}`,
      `  AI      : gemini=${env.GOOGLE_GENERATIVE_AI_API_KEY ? 'configured' : 'missing'}, groq=${env.GROQ_API_KEY ? 'configured' : 'missing'}, decision2=${env.ENABLE_DECISIONS_API ? 'enabled' : 'disabled'}, embeddings=${env.ENABLE_EMBEDDINGS ? 'enabled' : 'disabled'}`,
      `  Swagger : ${enableSwagger ? `http://localhost:${env.PORT}/docs` : 'disabled'}`,
      '',
    ].join('\n'),
  );
}

start().catch((err: unknown) => {
  console.error('Failed to start Meero API:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
