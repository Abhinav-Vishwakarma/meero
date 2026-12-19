'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import React from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ErrorState, LoadingState, MetricCard, PageHeader } from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface AnalyticsOverview {
  totals: {
    requests: number;
    decisions: number;
    approved: number;
    rejected: number;
    requestInfo: number;
    escalated: number;
    pendingApprovals: number;
    activePolicies: number;
    companyDocuments: number;
    pendingDocuments: number;
    verifiedEvidence: number;
    totalEvidence: number;
    activeExceptions: number;
  };
  outcomesBreakdown: Array<{ name: string; value: number }>;
  topReasonCodes: Array<{ code: string; count: number }>;
}

export default function OverviewPage(): React.ReactElement {
  const query = useQuery({
    queryKey: queryKeys.analytics.overview(),
    queryFn: () => apiFetch<AnalyticsOverview>('/api/v1/analytics/overview'),
  });

  if (query.isLoading) return <DashboardShell title="Overview"><LoadingState /></DashboardShell>;
  if (query.isError || !query.data) {
    return <DashboardShell title="Overview"><ErrorState message="Failed to load dashboard metrics." onRetry={() => void query.refetch()} /></DashboardShell>;
  }

  const { totals, outcomesBreakdown, topReasonCodes } = query.data;

  return (
    <DashboardShell title="Overview">
      <PageHeader
        title="Organization Overview"
        description="Real database-backed governance metrics across active policies, evidence, requests, and approvals."
        actions={
          <div className="flex gap-2">
            <Link
              href="/documents"
              className="rounded-full border px-4 py-1.5 text-xs font-semibold"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              Upload Policy Doc
            </Link>
            <Link
              href="/assistant"
              className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Open Assistant
            </Link>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <MetricCard label="Total Requests" value={totals.requests} hint={`${totals.decisions} evaluated`} />
        <MetricCard label="Pending Approvals" value={totals.pendingApprovals} hint="Awaiting human review" />
        <MetricCard label="Active Policies" value={totals.activePolicies} hint={`${totals.companyDocuments} documents`} />
        <MetricCard
          label="Verified Evidence"
          value={`${totals.verifiedEvidence}/${totals.totalEvidence}`}
          hint={`${totals.activeExceptions} active exception(s)`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div
          className="rounded-[var(--radius-xl)] border p-5"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <h3 className="mb-4 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Decisions by Outcome
          </h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={outcomesBreakdown}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <Tooltip />
                <Bar dataKey="value" fill="#818CF8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div
          className="rounded-[var(--radius-xl)] border p-5 space-y-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Frequently Triggered Reason Codes
          </h3>
          {topReasonCodes.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              No decisions recorded yet.
            </p>
          ) : (
            <div className="space-y-2">
              {topReasonCodes.map((r) => (
                <div
                  key={r.code}
                  className="flex items-center justify-between rounded-[var(--radius-md)] border px-3 py-2 text-xs"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg)' }}
                >
                  <span className="font-mono" style={{ color: 'var(--text-primary)' }}>
                    {r.code}
                  </span>
                  <span className="font-semibold tabular-nums" style={{ color: 'var(--accent-primary)' }}>
                    {r.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
