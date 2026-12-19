# Performance Targets & Guardrails

## 1. Baseline Targets

| Metric | Target |
|---|---|
| Standard REST API p95 (non-LLM) | `< 200 ms` |
| Deterministic policy evaluation | `< 50 ms` |
| SSE first event emission (`run.started`) | `< 500 ms` |
| Hackathon evaluation API end-to-end | Reliable within organizer timeout with Gemini primary + Groq fallback |
| Web Core Web Vitals (LCP / CLS / INP) | LCP `< 2.5s`, CLS `< 0.1`, INP `< 200ms` |

## 2. Key Practices

- **Database:** Composite indexes leading with `organization_id`; cursor pagination on large/append-only tables; avoid N+1 queries.
- **Caching:** Cache slow-changing active policy bundles and reference metadata in Upstash Redis (`org:{orgId}:...`) with explicit invalidation on publish/update.
- **AI Gateway:** Bound timeouts, max tokens, and retry counts; stream text/events early rather than waiting for full response.
- **Frontend:** Use TanStack Query stale times, atomic Zustand selectors, route/component code splitting, virtualized/paginated tables (`TanStack Table`), and lightweight CSS transitions for high-frequency interactions.
- **File processing:** Stream multipart uploads with size bounds; hash incrementally without loading unbounded blobs into memory.
