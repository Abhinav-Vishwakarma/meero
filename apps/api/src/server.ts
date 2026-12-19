import { ApiEnvSchema, parseEnv } from '@meero/config';
import { evaluateDecisionRequest } from '@meero/decision-engine';
import { RunEventHub } from '@meero/events';
import { verifyClerkSessionToken } from '@meero/identity';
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
    resolveActor: async () => null, // Wired to DB membership repository during live deployment
    evaluateDecision: evaluateDecisionRequest,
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
