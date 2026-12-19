# Meero — Quick Startup Guide

## 1. Prerequisites

- **Node.js** `>= 22`
- **pnpm** `10+`
- **Docker Desktop** (for local PostgreSQL 16 & Redis 7)

## 2. Install & Configure

```bash
pnpm install
cp .env.example .env
```

Fill in real values in `.env` when using live services (never commit `.env`):
- **Database/Cache (local defaults):** `DB_DRIVER=local`, `DATABASE_URL`, `CACHE_DRIVER=local`, `REDIS_URL`
- **Auth (Clerk):** `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_ISSUER`
- **AI Gateway:** `GOOGLE_GENERATIVE_AI_API_KEY`, `GROQ_API_KEY`
- **Decisions API (optional):** `ENABLE_DECISIONS_API=true`, `DECISIONS_MODEL=gemini-decision-2`
- **Storage (Blomp S3):** `BLOMP_ENDPOINT`, `BLOMP_BUCKET`, `BLOMP_ACCESS_KEY_ID`, `BLOMP_SECRET_ACCESS_KEY`, `BLOMP_FORCE_PATH_STYLE=true`

## 3. Start Local Infrastructure (Docker Compose)

```bash
pnpm run infra:up     # starts postgres:16-alpine & redis:7-alpine
pnpm run infra:ps     # confirm both show (healthy)
pnpm run db:migrate   # applies Drizzle SQL migrations
pnpm run db:seed      # seeds fictional isolated demo org (meero-demo)
```

## 4. Start Apps

```bash
# Start backend API (http://localhost:3001)
pnpm run dev:api

# Start frontend + public docs (http://localhost:3000) in a second terminal
pnpm run dev:web
```

Or run both together in one command:

```bash
pnpm --parallel --filter @meero/api --filter @meero/web dev
```

## 5. Local URLs

| Service | URL |
|---|---|
| Web App (Landing) | `http://localhost:3000` |
| Demo Workspace (Fictional) | `http://localhost:3000/demo` |
| Employee Assistant | `http://localhost:3000/assistant` |
| Public Docs | `http://localhost:3000/docs` |
| API Liveness | `http://localhost:3001/health/live` |
| API Readiness | `http://localhost:3001/health/ready` |
| Swagger OpenAPI UI (dev/test) | `http://localhost:3001/docs` |

## 6. Stop / Restart

```bash
pnpm run infra:down   # stop Postgres & Redis (keeps volumes)
pnpm run infra:up     # restart Postgres & Redis
```

Stop `dev:api` / `dev:web` with `Ctrl + C`.

## 7. Smoke Tests & Common Fixes

```bash
node scripts/smoke-models.mjs   # live Gemini/Groq/Decision-2 probe (uses minimal tokens)
```

| Issue | Quick Fix |
|---|---|
| `Invalid API environment configuration` | Check `.env` has all required keys from `.env.example` (no blank required vars). |
| `ECONNREFUSED :5432` or `:6379` | Start Docker Desktop and run `pnpm run infra:up`. |
| `Cannot find module 'dist/...'` | Run `pnpm run build` once after fresh clone. |
| Swagger `/docs` returns `404` | Set `ENABLE_SWAGGER_UI=true` in `.env` (defaults off when `NODE_ENV=production`). |
