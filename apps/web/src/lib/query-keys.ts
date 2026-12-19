import type { QueryClient } from '@tanstack/react-query';

/**
 * Organization-scoped TanStack Query key factories.
 * Every tenant-owned key begins with ['org', orgId, ...].
 */
export const queryKeys = {
  auth: {
    me: () => ['auth', 'me'] as const,
  },
  decisions: {
    all: (orgId: string) => ['org', orgId, 'decisions'] as const,
    list: (orgId: string, status?: string) =>
      ['org', orgId, 'decisions', 'list', { status: status ?? 'all' }] as const,
    detail: (orgId: string, decisionId: string) =>
      ['org', orgId, 'decisions', 'detail', decisionId] as const,
  },
  requests: {
    all: (orgId: string) => ['org', orgId, 'requests'] as const,
  },
  evidence: {
    all: (orgId: string) => ['org', orgId, 'evidence'] as const,
  },
  conversations: {
    all: (orgId: string) => ['org', orgId, 'conversations'] as const,
  },
  runs: {
    events: (orgId: string, runId: string) => ['org', orgId, 'runs', runId, 'events'] as const,
  },
} as const;

export const QUERY_STALE_TIMES = {
  queues: 10_000,
  lists: 30_000,
  config: 60_000,
} as const;

/**
 * Must be called on logout or organization switch to prevent cross-tenant cache leaks.
 */
export function clearTenantQueryCache(queryClient: QueryClient): void {
  queryClient.clear();
}
