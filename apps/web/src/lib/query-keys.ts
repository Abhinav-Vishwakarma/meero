import type { QueryClient } from '@tanstack/react-query';

export const queryKeys = {
  auth: {
    me: () => ['auth', 'me'] as const,
  },
  org: {
    current: () => ['org', 'current'] as const,
    departments: () => ['org', 'departments'] as const,
    members: () => ['org', 'members'] as const,
    invitations: () => ['org', 'invitations'] as const,
  },
  documents: {
    all: () => ['documents'] as const,
    list: (category?: string, status?: string) =>
      ['documents', 'list', { category: category ?? 'all', status: status ?? 'all' }] as const,
    detail: (id: string) => ['documents', 'detail', id] as const,
  },
  policies: {
    all: () => ['policies'] as const,
    detail: (id: string) => ['policies', 'detail', id] as const,
    templates: () => ['policies', 'templates'] as const,
  },
  evidence: {
    all: (orgId = 'active') => ['org', orgId, 'evidence'] as const,
  },
  conversations: {
    all: (orgId = 'active') => ['org', orgId, 'conversations'] as const,
    detail: (id: string) => ['conversations', 'detail', id] as const,
  },
  requests: {
    all: (orgId = 'active') => ['org', orgId, 'requests'] as const,
    detail: (id: string) => ['requests', 'detail', id] as const,
  },
  decisions: {
    all: (orgId = 'active') => ['org', orgId, 'decisions'] as const,
    list: (orgId = 'active', status?: string) =>
      ['org', orgId, 'decisions', 'list', { status: status ?? 'all' }] as const,
    detail: (orgId = 'active', decisionId = '') =>
      ['org', orgId, 'decisions', 'detail', decisionId] as const,
  },
  approvals: {
    all: () => ['approvals'] as const,
  },
  exceptions: {
    all: () => ['exceptions'] as const,
  },
  workflows: {
    all: () => ['workflows'] as const,
  },
  analytics: {
    overview: () => ['analytics', 'overview'] as const,
  },
  developer: {
    apiKeys: () => ['developer', 'api-keys'] as const,
    webhooks: () => ['developer', 'webhooks'] as const,
    agents: () => ['developer', 'agents'] as const,
  },
  audit: {
    all: (filter?: string) => ['audit', { filter: filter ?? '' }] as const,
  },
  notifications: {
    all: () => ['notifications'] as const,
  },
  simulations: {
    scenarios: () => ['simulations', 'scenarios'] as const,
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

export function clearTenantQueryCache(queryClient: QueryClient): void {
  queryClient.clear();
}
