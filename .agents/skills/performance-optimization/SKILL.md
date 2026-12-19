---
name: performance-optimization
description: Measure and optimize Meero API, DB, Redis caching, AI gateway, and frontend Core Web Vitals performance.
---

# Performance Optimization Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Meet latency, throughput, and Core Web Vitals targets without weakening security or clarity.
- **When to use:** Slow queries, sluggish UI renders, large bundles, slow policy lookups, or high AI latency/cost.
- **When not to use:** Speculative micro-optimizations without measurements.
- **Required context:** `docs/engineering/PERFORMANCE.md`, `DATA_MODEL.md`, `STATE_MANAGEMENT.md`.
- **Preconditions:** Reproducible baseline measurement collected.
- **Workflow:** (1) Measure bottleneck (EXPLAIN ANALYZE, API timing, React Profiler, bundle stats, `model_usage.latency_ms`). (2) Apply targeted fix: composite `org_id` index, cursor pagination, Upstash Redis cache with explicit invalidation, TanStack Query staleTime, atomic Zustand selectors, code splitting, or bounded AI prompt/step budget. (3) Re-measure and verify no behavioral/security regression.
- **Security considerations:** Cache keys MUST be namespaced `org:{orgId}:...`. Never cache unauthorized responses or bypass policy invalidation for speed.
- **Validation requirements:** Before/after measurements + regression/tenant-isolation tests.
- **Expected deliverables:** Measured improvement summary, minimal code/index change, updated tests.
- **Completion checklist:** Baseline recorded · Improvement verified · Tenant-safe caching · No premature complexity.
- **Common failure patterns:** Caching without invalidation · Missing `organization_id` in cache key · Over-memoizing trivial components · Premature microservices.
- **References:** `PERFORMANCE.md`, `DATA_MODEL.md`, `STATE_MANAGEMENT.md`.
