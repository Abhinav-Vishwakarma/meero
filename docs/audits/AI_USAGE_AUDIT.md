# AI Usage & Token Consumption Audit

| Operation | Provider | Model | Expected AI Calls | Notes |
|---|---|---|---|---|
| Opening `/`, slash commands | None | — | **0** | Pure client registry |
| Searching employees/customers/vendors | None | — | **0** | Direct REST API |
| CSV template & AI prompt generation | None | — | **0** | Generated from `RECORD_SCHEMAS` |
| CSV import preview & commit | None | — | **0** | RFC 4180 deterministic parser |
| Deterministic decision evaluation | None | — | **0** | Pure `@meero/decision-engine` |
| Structured `/refund`, `/expense`, `/payment` | None | — | **0** | Direct submission |
| Document approval indexing | Google | `gemini-embedding-2` | **1 batch** | 768-dim MRL embeddings |
| Policy drafting (when NL used) | Gemini → Groq | Flash Lite chain | **1** | Fallback only on 429/5xx |
| Policy Q&A / RAG knowledge response | Gemini → Groq | Flash Lite chain | **1** (+1 embed) | Grounded in Qdrant chunks |
| Advisory semantic eval (optional) | Google | `gemini-decision-2` | **0–1** | `0` output tokens; feature-flagged |

**Known Gap:** `MetricsCollector` (`packages/observability/src/metrics.ts`) tracks token counts in-memory only; persisting per-call rows into a Neon `ai_usage_logs` table is queued for a future pass. No synthetic token counts are fabricated.
