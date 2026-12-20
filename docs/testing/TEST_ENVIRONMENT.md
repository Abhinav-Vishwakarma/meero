# Test Environment Setup

```powershell
# 1. Start PostgreSQL 16, Redis 7, and Qdrant
docker compose up -d postgres redis qdrant

# 2. Apply Drizzle migrations (33 tables)
pnpm run db:migrate

# 3. Start API (port 4000) & Web App (port 3000)
pnpm run dev
```

Required `.env` variables (never commit or print values): `DATABASE_URL`, `REDIS_URL`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `BLOMP_*` (or `STORAGE_DRIVER=local` for non-prod), `ENABLE_QDRANT`, `QDRANT_URL`, `QDRANT_COLLECTION`.

Health endpoints:
- `GET http://localhost:4000/health/live`
- `GET http://localhost:4000/health/ready`
- `GET http://localhost:4000/docs` (Swagger UI when enabled)
