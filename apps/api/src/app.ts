import type { IncomingMessage, ServerResponse } from 'node:http';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import type { Logger } from '@meero/observability';
import Fastify, { type FastifyInstance, type RawServerDefault } from 'fastify';
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from 'fastify-type-provider-zod';
import { registerCorrelationAndErrors } from './plugins/correlation-and-errors.js';
import { registerAuthRoutes } from './routes/auth.js';
import { registerDecisionRoutes } from './routes/decisions.js';
import { registerDemoRoutes } from './routes/demo.js';
import { registerHealthRoutes } from './routes/health.js';
import { registerMetricsRoutes } from './routes/metrics.js';
import { registerRunRoutes } from './routes/runs.js';
import type { AppDependencies } from './types.js';

export type MeeroFastifyApp = FastifyInstance<
  RawServerDefault,
  IncomingMessage,
  ServerResponse,
  Logger
>;

export async function buildApp(deps: AppDependencies): Promise<MeeroFastifyApp> {
  const app = Fastify({
    loggerInstance: deps.logger,
    bodyLimit: 1024 * 1024, // 1 MB JSON body limit
    disableRequestLogging: false,
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(helmet, { contentSecurityPolicy: false });
  await app.register(cors, {
    origin: deps.corsAllowedOrigins.length > 0 ? [...deps.corsAllowedOrigins] : false,
    credentials: true,
  });

  if (deps.enableSwagger) {
    await app.register(swagger, {
      openapi: {
        openapi: '3.1.0',
        info: {
          title: 'Meero Platform API',
          description: 'Multi-source Evidence Evaluation and Risk Orchestration — Verify before you act.',
          version: '0.1.0',
        },
        components: {
          securitySchemes: {
            bearerAuth: {
              type: 'http',
              scheme: 'bearer',
              bearerFormat: 'JWT',
            },
          },
        },
      },
      transform: jsonSchemaTransform,
    });

    await app.register(swaggerUi, {
      routePrefix: '/docs',
      uiConfig: {
        docExpansion: 'list',
        deepLinking: false,
      },
    });
  }

  registerCorrelationAndErrors(app, deps.metrics);
  registerHealthRoutes(app, deps);
  registerDemoRoutes(app, deps);
  registerAuthRoutes(app, deps);
  registerDecisionRoutes(app, deps);
  registerRunRoutes(app, deps);
  registerMetricsRoutes(app, deps);

  return app;
}
