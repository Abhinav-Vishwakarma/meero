'use client';

import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { ErrorState, LoadingState, MetricCard, PageHeader, StatusBadge } from '@/components/shared-ui';
import { AdminShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';

export default function PlatformPage(): React.ReactElement {
  const query = useQuery({
    queryKey: ['platform', 'overview'],
    queryFn: () =>
      apiFetch<{
        organizations: Array<{ id: string; name: string; slug: string; isDemo: boolean; status: string }>;
        health: { db: string; cache: string };
      }>('/api/v1/platform/overview'),
    retry: false,
  });

  return (
    <AdminShell title="Platform Admin">
      <PageHeader
        title="Platform Overview"
        description="System health and organization metadata only. Private tenant documents are never accessible here."
      />
      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message="Platform Super Admin access required. Demo role switching cannot grant platform admin privileges." />
      ) : (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <MetricCard label="Organizations" value={query.data?.organizations.length ?? 0} />
            <MetricCard label="PostgreSQL" value={query.data?.health.db ?? 'unknown'} />
            <MetricCard label="Redis Cache" value={query.data?.health.cache ?? 'unknown'} />
          </div>
          <div
            className="rounded-[var(--radius-xl)] border p-5 space-y-2"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          >
            {(query.data?.organizations ?? []).map((o) => (
              <div key={o.id} className="flex items-center justify-between text-xs py-1.5">
                <span>{o.name} ({o.slug})</span>
                <StatusBadge status={o.isDemo ? 'demo' : o.status} />
              </div>
            ))}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
