# Deployment & Environment Architecture

## 1. Environments

| Environment | Frontend (`apps/web`) | Backend (`apps/api`) | Database | Storage / Cache |
|---|---|---|---|---|
| **Local Dev** | `pnpm run dev:web` (`:3000`) | `pnpm run dev:api` (`:3001`) | Docker Compose PG 16 (`DB_DRIVER=local`) | Docker Compose Redis 7 (`CACHE_DRIVER=local`) |
| **Preview / PR** | AWS Amplify Hosting preview | Railway preview (optional) | Neon ephemeral branch (`DB_DRIVER=neon`) | Upstash Redis + Blomp dev prefix |
| **Production** | **AWS Amplify Hosting** (`amplify.yml`) | **Railway** (`apps/api/railway.json`) | **Neon PostgreSQL** (`DB_DRIVER=neon`) | **Upstash Redis** (`CACHE_DRIVER=upstash`) + **Blomp S3** |

## 2. CI/CD (GitHub Actions — `.github/workflows/ci.yml`)

Pipeline stages on every PR and push to `main`:
1. Frozen install (`pnpm install --frozen-lockfile`).
2. Dependency-boundary & circular-import check (`pnpm run check:boundaries`).
3. Docs consistency check (`pnpm run check:docs`).
4. TypeScript strict typecheck (`pnpm run typecheck`) + ESLint (`pnpm run lint`).
5. Vitest unit, contract, adversarial, and `axe-core` (`jsdom`) accessibility tests (`pnpm run test`).
6. Full workspace build including `next build` & public `/docs` (`pnpm run build`).
7. Manual browser smoke checklist post-deploy (no heavyweight browser automation framework).

## 3. Environment Variable Categories (Validated at Startup)

- **Core:** `NODE_ENV`, `APP_URL`, `API_URL`, `PORT`, `LOG_LEVEL`, `CORS_ALLOWED_ORIGINS`
- **Database switching:** `DB_DRIVER` (`local` | `neon`), `DATABASE_URL`
- **Cache switching:** `CACHE_DRIVER` (`local` | `upstash`), `REDIS_URL` (local), `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` (upstash)
- **Auth (Clerk):** `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_ISSUER`
- **AI Gateway:** `AI_PRIMARY_PROVIDER=gemini`, `AI_PRIMARY_MODEL`, `GOOGLE_GENERATIVE_AI_API_KEY`, `AI_FALLBACK_PROVIDER=groq`, `AI_FALLBACK_MODEL`, `GROQ_API_KEY`
- **Storage (Blomp):** `BLOMP_ENDPOINT`, `BLOMP_REGION`, `BLOMP_BUCKET`, `BLOMP_ACCESS_KEY_ID`, `BLOMP_SECRET_ACCESS_KEY`, `BLOMP_FORCE_PATH_STYLE=true`
- **Observability & Docs:** `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, `LANGFUSE_HOST`, `ENABLE_SWAGGER_UI=false` (recommended in production)
- **Safety Flags:** `HACKATHON_SIMULATION_ONLY=true`, `ENABLE_DEMO_WORKSPACE=true`

Never commit real `.env` files. Provide `.env.example` with placeholders only.

## 4. Production Deployment Steps

### Backend — Railway (`apps/api/railway.json`)
1. Connect GitHub repository to Railway; point config to `apps/api/railway.json`.
2. Set production secrets in Railway Variables (`DB_DRIVER=neon`, `CACHE_DRIVER=upstash`, `ENABLE_SWAGGER_UI=false`, Clerk, Gemini, Groq, Blomp, `CORS_ALLOWED_ORIGINS=https://<web-domain>`).
3. Run additive migration once against Neon: `pnpm run db:migrate`.
4. Seed isolated fictional demo org only if needed: `ALLOW_DEMO_SEED=true pnpm run db:seed`.
5. Confirm `/health/live` returns `200` and `/health/ready` returns `200`.

### Frontend — AWS Amplify Hosting (`amplify.yml`)
1. Connect GitHub repository to AWS Amplify Hosting (monorepo app root: `apps/web`).
2. Amplify reads root `amplify.yml` automatically.
3. Configure `NEXT_PUBLIC_API_URL=https://<api-domain>` and `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`.
4. Deploy and verify `/`, `/demo`, `/assistant`, and `/docs`.

## 5. Post-Deploy Smoke Checks

```bash
# 1. API Liveness & Readiness
curl -fsS https://<api-domain>/health/live
curl -fsS https://<api-domain>/health/ready

# 2. Protected route denies unauthenticated caller with ErrorEnvelopeSchema (401)
curl -i https://<api-domain>/api/v1/auth/me

# 3. Swagger disabled in production (expected 404 when ENABLE_SWAGGER_UI=false)
curl -i https://<api-domain>/docs/json

# 4. Web landing, demo, and public docs return HTTP 200
curl -fsS -o /dev/null -w "%{http_code}\n" https://<web-domain>/
curl -fsS -o /dev/null -w "%{http_code}\n" https://<web-domain>/demo
curl -fsS -o /dev/null -w "%{http_code}\n" https://<web-domain>/docs
```

## 6. Rollback Procedure

1. **Frontend (Amplify):** Redeploy previous known-good build from Amplify Hosting console.
2. **Backend (Railway):** Roll back to previous deployment revision in Railway.
3. **Database (Neon):** Migrations are strictly additive; if needed, restore Neon point-in-time branch snapshot (never run destructive `DROP` scripts in emergency rollback).
4. **Incident record:** Log root cause and recovery verification in `docs/tracking/ISSUE_REGISTER.md` (and `SECURITY_REGISTER.md` if security-related).
