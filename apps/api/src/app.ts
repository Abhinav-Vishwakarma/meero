import type { IncomingMessage, ServerResponse } from 'node:http';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import multipart from '@fastify/multipart';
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
import { registerAnalyticsRoutes } from './routes/analytics.js';
import { registerApprovalRoutes } from './routes/approvals.js';
import { registerAuditRoutes } from './routes/audit.js';
import { registerAuthRoutes } from './routes/auth.js';
import { registerChallengeRoutes } from './routes/challenge.js';
import { registerConversationRoutes } from './routes/conversations.js';
import { registerDecisionRoutes } from './routes/decisions.js';
import { registerDemoRoutes } from './routes/demo.js';
import { registerDeveloperRoutes } from './routes/developer.js';
import { registerDocumentRoutes } from './routes/documents.js';
import { registerEvidenceRoutes } from './routes/evidence.js';
import { registerExceptionRoutes } from './routes/exceptions.js';
import { registerHealthRoutes } from './routes/health.js';
import { registerKnowledgeRoutes } from './routes/knowledge.js';
import { registerJudgeBulkRoutes } from './routes/judge-bulk.js';
import { registerMetricsRoutes } from './routes/metrics.js';
import { registerNotificationRoutes } from './routes/notifications.js';
import { registerOrganizationRoutes } from './routes/organizations.js';
import { registerPlatformRoutes } from './routes/platform.js';
import { registerPolicyRoutes } from './routes/policies.js';
import { registerRecordRoutes } from './routes/records.js';
import { registerRequestRoutes } from './routes/requests.js';
import { registerRunRoutes } from './routes/runs.js';
import { registerSimulationRoutes } from './routes/simulations.js';
import { registerWorkflowRoutes } from './routes/workflows.js';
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
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Request-Id',
      'X-Meero-Demo-Mode',
      'X-Meero-Demo-Role',
      'Last-Event-ID',
    ],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await app.register(multipart, {
    limits: {
      fileSize: 10 * 1024 * 1024, // 10 MB per file
      files: 5,
    },
  });

  if (deps.enableSwagger) {
    await app.register(swagger, {
      openapi: {
        openapi: '3.1.0',
        info: {
          title: 'Meero Platform API',
          description: 'Multi-source Evidence Evaluation and Risk Orchestration — Verify before you act.',
          version: '0.2.0',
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
  registerChallengeRoutes(app, deps);
  registerJudgeBulkRoutes(app, deps);
  registerDemoRoutes(app, deps);
  registerAuthRoutes(app, deps);
  registerDecisionRoutes(app, deps);
  registerRunRoutes(app, deps);
  registerMetricsRoutes(app, deps);
  registerSimulationRoutes(app, deps);

  // Full database-backed platform modules
  if (deps.db) {
    registerOrganizationRoutes(app, deps);
    registerDocumentRoutes(app, deps);
    registerKnowledgeRoutes(app, deps);
    registerPolicyRoutes(app, deps);
    registerRecordRoutes(app, deps);
    registerEvidenceRoutes(app, deps);
    registerConversationRoutes(app, deps);
    registerRequestRoutes(app, deps);
    registerApprovalRoutes(app, deps);
    registerExceptionRoutes(app, deps);
    registerWorkflowRoutes(app, deps);
    registerAnalyticsRoutes(app, deps);
    registerDeveloperRoutes(app, deps);
    registerAuditRoutes(app, deps);
    registerNotificationRoutes(app, deps);
    registerPlatformRoutes(app, deps);
  }

  return app;
}
