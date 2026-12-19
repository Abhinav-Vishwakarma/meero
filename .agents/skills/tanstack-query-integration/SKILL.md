---
name: tanstack-query-integration
description: Implement TanStack Query hooks, org-scoped query keys, mutations, caching, and invalidation in Meero.
---

# TanStack Query Integration Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Standardize all persisted server-state fetching, caching, mutations, and invalidation.
- **When to use:** Connecting `apps/web` to any `apps/api` REST endpoint.
- **When not to use:** Pure client UI state (use `zustand-store-development`) or live SSE token streams (use `sse-streaming-and-events`).
- **Required context:** `docs/architecture/STATE_MANAGEMENT.md`, `docs/architecture/API_CONTRACTS.md`, `packages/contracts`.
- **Preconditions:** Typed API contract exists; centralized API client available.
- **Workflow:** (1) Create/extend feature query key factory prefixed with `['org', orgId, ...]`. (2) Write typed `use*Query` / `use*Mutation` hooks calling the centralized API client with `AbortSignal`. (3) Apply documented stale times and retry policy (never retry `4xx` or mutations). (4) Invalidate affected query prefixes on mutation success. (5) Reconcile after completed SSE runs.
- **Security considerations:** Clear full cache (`queryClient.clear()`) on logout and org switch. **Never** use optimistic updates on approvals, overrides, permissions, policy publishes, or irreversible actions.
- **Validation requirements:** Test loading/empty/error states, invalidation behavior, and org-switch cache clearing.
- **Expected deliverables:** Query key factory, typed hooks, component integration.
- **Completion checklist:** Org-scoped keys · Centralized client · Proper retry/staleTime · No server data copied to Zustand · No unsafe optimistic updates.
- **Common failure patterns:** Direct `fetch` in components · Missing `orgId` in keys · Retrying `403`/`422` · Forgetting invalidation after mutations.
- **References:** `STATE_MANAGEMENT.md`, `API_CONTRACTS.md`.
