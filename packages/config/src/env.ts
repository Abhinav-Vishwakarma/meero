import { z } from 'zod';

const BooleanStringSchema = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true');

export const DbDriverSchema = z.enum(['local', 'neon']).default('local');
export const CacheDriverSchema = z.enum(['local', 'upstash']).default('local');

export const CoreEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  APP_URL: z.string().url(),
  API_URL: z.string().url(),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
});

export const ApiEnvSchema = CoreEnvSchema.extend({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  ENABLE_SWAGGER_UI: BooleanStringSchema.optional(),
  CORS_ALLOWED_ORIGINS: z.string().optional(),
  DB_DRIVER: DbDriverSchema,
  DATABASE_URL: z.string().min(1),
  CACHE_DRIVER: CacheDriverSchema,
  REDIS_URL: z.string().min(1).optional(),
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
  CLERK_SECRET_KEY: z.string().min(1),
  CLERK_ISSUER: z.string().url(),
  AI_PRIMARY_PROVIDER: z.literal('gemini').default('gemini'),
  AI_PRIMARY_MODEL: z.string().min(1).default('gemini-2.5-flash'),
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().min(1),
  AI_FALLBACK_PROVIDER: z.literal('groq').default('groq'),
  AI_FALLBACK_MODEL: z.string().min(1).default('llama-3.3-70b-versatile'),
  GROQ_API_KEY: z.string().min(1),
  BLOMP_ENDPOINT: z.string().url(),
  BLOMP_REGION: z.string().min(1).default('us-east-1'),
  BLOMP_BUCKET: z.string().min(1),
  BLOMP_ACCESS_KEY_ID: z.string().min(1),
  BLOMP_SECRET_ACCESS_KEY: z.string().min(1),
  BLOMP_FORCE_PATH_STYLE: BooleanStringSchema.default('true'),
  LANGFUSE_PUBLIC_KEY: z.string().min(1).optional(),
  LANGFUSE_SECRET_KEY: z.string().min(1).optional(),
  LANGFUSE_HOST: z.string().url().optional(),
  HACKATHON_SIMULATION_ONLY: BooleanStringSchema.default('true'),
  ENABLE_DEMO_WORKSPACE: BooleanStringSchema.default('true'),
}).superRefine((env, ctx) => {
  if (env.CACHE_DRIVER === 'local' && !env.REDIS_URL) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['REDIS_URL'],
      message: 'REDIS_URL is required when CACHE_DRIVER=local',
    });
  }
  if (env.CACHE_DRIVER === 'upstash') {
    if (!env.UPSTASH_REDIS_REST_URL) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['UPSTASH_REDIS_REST_URL'],
        message: 'UPSTASH_REDIS_REST_URL is required when CACHE_DRIVER=upstash',
      });
    }
    if (!env.UPSTASH_REDIS_REST_TOKEN) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['UPSTASH_REDIS_REST_TOKEN'],
        message: 'UPSTASH_REDIS_REST_TOKEN is required when CACHE_DRIVER=upstash',
      });
    }
  }
});

export type DbDriver = z.infer<typeof DbDriverSchema>;
export type CacheDriver = z.infer<typeof CacheDriverSchema>;
export type CoreEnv = z.infer<typeof CoreEnvSchema>;
export type ApiEnv = z.infer<typeof ApiEnvSchema>;

/**
 * Validates environment variables at startup without ever leaking secret values.
 */
export function parseEnv<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  source: Record<string, string | undefined>,
  label = 'environment',
): z.infer<TSchema> {
  const result = schema.safeParse(source);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid ${label} configuration:\n${issues}`);
  }
  return result.data;
}
