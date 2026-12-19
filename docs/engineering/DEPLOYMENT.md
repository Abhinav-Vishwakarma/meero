# Deployment & Environment Architecture

## 1. Environments

| Environment | Frontend (`apps/web`) | Backend (`apps/api`) | Database | Storage / Cache |
|---|---|---|---|---|
| **Local Dev** | `next dev` | `tsx watch` Fastify | Neon dev branch (or local PG) | Upstash dev / Blomp dev bucket |
| **Preview / PR** | AWS Amplify Hosting preview | Railway preview (optional) | Neon ephemeral branch | Isolated prefix |
| **Production** | **AWS Amplify Hosting** | **Railway** | **Neon PostgreSQL** | **Upstash Redis + Blomp S3** |

## 2. CI/CD (GitHub Actions)

Pipeline stages on every PR and push to `main`:
1. Install dependencies with frozen lockfile (`pnpm install --frozen-lockfile`).
2. Dependency-boundary & circular-import check.
3. TypeScript strict typecheck + ESLint.
4. Vitest unit, policy, authorization, and adversarial suites.
5. Build `apps/web` (including Fumadocs) and `apps/api`.
6. Playwright smoke & accessibility checks against preview/test server.
7. Trigger deployment only after checks pass.

## 3. Environment Variable Categories (Validated at Startup)

- **Core:** `NODE_ENV`, `APP_URL`, `API_URL`, `LOG_LEVEL`
- **Database:** `DATABASE_URL`
- **Auth (Clerk):** `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_ISSUER`
- **AI Gateway:** `AI_PRIMARY_PROVIDER=gemini`, `AI_PRIMARY_MODEL`, `GOOGLE_GENERATIVE_AI_API_KEY`, `AI_FALLBACK_PROVIDER=groq`, `AI_FALLBACK_MODEL`, `GROQ_API_KEY`
- **Cache:** `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`
- **Storage (Blomp):** `BLOMP_ENDPOINT`, `BLOMP_REGION`, `BLOMP_BUCKET`, `BLOMP_ACCESS_KEY_ID`, `BLOMP_SECRET_ACCESS_KEY`, `BLOMP_FORCE_PATH_STYLE=true`
- **Observability:** `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, `LANGFUSE_HOST`
- **Feature / Safety:** `HACKATHON_SIMULATION_ONLY=true`, `ENABLE_DEMO_WORKSPACE=true`

Never commit real `.env` files. Provide `.env.example` with placeholders only.
