import { ApiEnvSchema, parseEnv } from '@meero/config';
import { evaluateDecisionRequest } from '@meero/decision-engine';
import { RunEventHub } from '@meero/events';
import { verifyClerkSessionToken } from '@meero/identity';
import {
  buildMeeroSemanticQuestions,
  createGeminiDecisionsAdapter,
  mapAnswersToAdvisorySignals,
} from '@meero/model-gateway';
import { createLogger, MetricsCollector } from '@meero/observability';
import { buildApp } from './app.js';
import { InMemoryRateLimiter } from './plugins/rate-limit.js';

async function start() {
  const env = parseEnv(ApiEnvSchema, process.env, 'API environment');
  const logger = createLogger({ level: env.LOG_LEVEL, name: 'meero-api' });
  const metrics = new MetricsCollector();
  const eventHub = new RunEventHub();

  const enableSwagger = env.ENABLE_SWAGGER_UI ?? env.NODE_ENV !== 'production';
  const corsAllowedOrigins = env.CORS_ALLOWED_ORIGINS
    ? env.CORS_ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
    : [env.APP_URL];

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

  const app = await buildApp({
    logger,
    metrics,
    eventHub,
    enableSwagger,
    corsAllowedOrigins,
    rateLimiter: new InMemoryRateLimiter(),
    verifyToken: (token) =>
      verifyClerkSessionToken(token, {
        secretKey: env.CLERK_SECRET_KEY,
        issuer: env.CLERK_ISSUER,
      }),
    resolveActor: async () => null, // Wired to DB membership repository when live DB auth is configured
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
    checkReadiness: async () => ({ db: 'ok', cache: 'ok' }),
  });

  const close = async () => {
    await app.close();
    process.exit(0);
  };
  process.on('SIGINT', () => void close());
  process.on('SIGTERM', () => void close());

  await app.listen({ port: env.PORT, host: '0.0.0.0' });
}

start().catch((err: unknown) => {
  console.error('Failed to start Meero API:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
