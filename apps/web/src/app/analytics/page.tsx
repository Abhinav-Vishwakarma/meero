'use client';

import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { ErrorState, LoadingState, MetricCard, PageHeader } from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

const COLORS = ['#22C55E', '#EF4444', '#F59E0B', '#A855F7'];

export default function AnalyticsPage(): React.ReactElement {
  const query = useQuery({
    queryKey: queryKeys.analytics.overview(),
    queryFn: () =>
      apiFetch<{
        totals: {
          approved: number;
          rejected: number;
          requestInfo: number;
          escalated: number;
          requests: number;
          pendingDocuments: number;
        };
        outcomesBreakdown: Array<{ name: string; value: number }>;
        categoryBreakdown: Array<{ name: string; value: number }>;
      }>('/api/v1/analytics/overview'),
  });

  if (query.isLoading) return <DashboardShell title="Analytics"><LoadingState /></DashboardShell>;
  if (query.isError || !query.data) {
    return <DashboardShell title="Analytics"><ErrorState message="Failed to load analytics." /></DashboardShell>;
  }

  const { totals, outcomesBreakdown, categoryBreakdown } = query.data;

  return (
    <DashboardShell title="Analytics">
      <PageHeader
        title="Decision Analytics"
        description="Live aggregates computed from persisted PostgreSQL records (zero synthetic statistics)."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <MetricCard label="Approved" value={totals.approved} />
        <MetricCard label="Rejected" value={totals.rejected} />
        <MetricCard label="Request Info" value={totals.requestInfo} />
        <MetricCard label="Escalated" value={totals.escalated} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div
          className="rounded-[var(--radius-xl)] border p-5"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <h3 className="mb-3 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Outcome Distribution
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={outcomesBreakdown} dataKey="value" nameKey="name" outerRadius={90} label>
                  {outcomesBreakdown.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div
          className="rounded-[var(--radius-xl)] border p-5 space-y-2"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <h3 className="mb-3 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Requests by Category
          </h3>
          {categoryBreakdown.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>No requests yet.</p>
          ) : (
            categoryBreakdown.map((c) => (
              <div
                key={c.name}
                className="flex items-center justify-between rounded-[var(--radius-md)] border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg)' }}
              >
                <span className="capitalize" style={{ color: 'var(--text-primary)' }}>{c.name}</span>
                <span className="font-mono font-semibold" style={{ color: 'var(--accent-primary)' }}>{c.value}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
