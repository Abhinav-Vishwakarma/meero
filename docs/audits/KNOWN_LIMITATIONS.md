# Known Limitations & Open Issues

1. **`ISS-001` (External):** Official Deception Challenge organizer endpoint contract is not yet finalized; `POST /api/v1/challenge/evaluate` implements a documented provisional adapter.
2. **Workspace `company_records` auto-hydration (`PARTIAL`):** `RecordSelector` fetches verified records in UI, but `apps/api/src/routes/conversations.ts` does not yet automatically join `company_records` rows into every free-text evaluation.
3. **Policy `maxDaysSinceTransaction` storage (`PARTIAL`):** Chat policy card passes `maxDaysSinceTransaction` in `notes`; promoting it to a first-class column on `PolicyRuleConfigSchema` is recommended for full live DB roundtrip editing.
4. **AI Usage Persistence (`PARTIAL`):** `MetricsCollector` is in-memory only; Neon PostgreSQL `ai_usage_logs` persistence is queued.
5. **Live Manual Browser & Qdrant Checks:** Browser voice recognition, live CSV upload smoke test, and `docker compose up -d qdrant` + `verify-qdrant-rag-live.mjs` await manual execution.
