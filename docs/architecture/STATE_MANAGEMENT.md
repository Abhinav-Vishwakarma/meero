# Frontend State Management

Meero strictly separates **server state**, **client/UI state**, **form state**, **URL state**, and **streaming run state**. Mixing these layers is a common source of stale data, duplicate fetches, and security leaks.

## 1. Decision Matrix

| State Type | Tool | Examples |
|---|---|---|
| Server state (persisted API data) | **TanStack Query** | Policies, decisions, evidence lists, approvals, audit logs, org settings |
| Global client / UI state | **Zustand** | Sidebar collapsed state, theme override, active panel/modal, temporary composer draft state, local React Flow builder canvas state |
| Component-local UI state | `useState` / `useReducer` | Dropdown open state, local disclosure toggles, hover previews |
| Form state & validation | **React Hook Form + Zod** | Policy editor, exception request form, org settings, structured chat forms |
| Shareable navigation state | **URL search params** | Filters, search query, active tab, sort column, pagination cursor |
| Live agent run stream | **SSE / AI SDK streaming adapter** | Active token stream, real-time `execution_events` timeline |

## 2. TanStack Query Rules

- **Centralized typed API client:** All HTTP calls go through a single typed client in `apps/web/src/lib/api-client.ts` that attaches correlation IDs, handles standard error envelopes, supports `AbortSignal`, and validates responses with `packages/contracts` schemas where appropriate.
- **Query key factories:** Define per-feature key factories. Always include `organizationId` for tenant-scoped data:
  ```ts
  export const decisionKeys = {
    all: (orgId: string) => ['org', orgId, 'decisions'] as const,
    list: (orgId: string, filters: DecisionFilters) =>
      [...decisionKeys.all(orgId), 'list', filters] as const,
    detail: (orgId: string, decisionId: string) =>
      [...decisionKeys.all(orgId), 'detail', decisionId] as const,
  };
  ```
- **Feature-specific hooks:** Colocate `useDecisionsQuery`, `useDecisionDetailQuery`, `useOverrideDecisionMutation`, etc., inside the feature module. Components never call `fetch` directly.
- **Stale times (defaults):**
  - Frequently changing queues (`approvals`, `runs`): `10_000 ms` (10s)
  - Standard lists (`decisions`, `requests`, `evidence`): `30_000 ms` (30s)
  - Slow-changing config (`policies`, `org`, `roles`): `60_000 ms` (60s)
  - Static reference metadata: `5 * 60_000 ms` (5m)
- **Retry policy:** Retry idempotent `GET` requests up to 2 times on network/`502`/`503`/`504`. **Never** retry `400`/`401`/`403`/`404`/`422`. **Never** auto-retry mutations.
- **Cache invalidation:** Mutations explicitly invalidate owning query key prefixes (and related counts/badges).
- **Optimistic updates:** Allowed **only** for reversible, low-risk UI actions (e.g., renaming a conversation). **Forbidden** for approvals, overrides, permission changes, policy publication, or irreversible actions.
- **Auth & org switch clearing:** Clear the entire TanStack Query cache (`queryClient.clear()`) on **logout** and **organization switch** to prevent cross-tenant flash or leakage.
- **UI states:** Every query-backed view must handle loading (skeleton), empty, and error (with retry where safe) states.

## 3. Zustand Rules

- Store **only** client-side UI/application state.
- **Never** duplicate TanStack Query server state inside Zustand.
- **Never** persist authentication tokens, confidential evidence, authorization decisions, or sensitive server data in `localStorage` or `sessionStorage`.
- Use **atomic selectors** (`useUiStore((s) => s.sidebarOpen)`) to prevent unnecessary rerenders.
- Keep stores small and domain-scoped (e.g., `useShellStore`, `useComposerStore`, `useWorkflowCanvasStore`). No monolithic god store.
- Reset ephemeral workspace/composer stores on logout and organization switch.

## 4. Forms (React Hook Form + Zod)

- Derive form schemas directly from `packages/contracts` Zod schemas (or `.pick()`/`.extend()` them).
- Display accessible inline field errors linked via `aria-describedby`.
- Disable duplicate submit while `isPending` and preserve user input on recoverable server validation errors.

## 5. URL State

- Keep shareable filters, pagination, active tab, and search terms in URL query params so pages are bookmarkable, reload-safe, and navigable with Back/Forward.

## 6. Streaming & Reconciliation

- Use the dedicated SSE / Vercel AI SDK streaming adapter for live conversational responses and `execution_events`.
- Temporary in-flight stream state lives in the streaming adapter or a narrowly scoped ephemeral Zustand store keyed by `runId`.
- When a run emits `decision.completed`, `run.failed`, or `run.cancelled`:
  1. Reconcile final state with persisted server data.
  2. Invalidate relevant TanStack Query keys (`decisions`, `requests`, `conversations`, `approvals`, `runs`).
  3. Clear temporary ephemeral buffers once persisted data is fetched.
