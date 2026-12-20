'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import Link from 'next/link';
import React from 'react';
import {
  DeleteButton,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatusBadge,
  formatMoney,
} from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface PolicyRow {
  id: string;
  code: string;
  title: string;
  category: string;
  status: string;
  versionCount: number;
  activeVersion: { versionNumber: number; rulesJson: { maxAutoApproveMinor?: number; currencyCode?: string } } | null;
  latestVersion: { versionNumber: number; rulesJson: { maxAutoApproveMinor?: number; currencyCode?: string } } | null;
}

export default function PoliciesPage(): React.ReactElement {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.policies.all(),
    queryFn: () => apiFetch<{ items: PolicyRow[] }>('/api/v1/policies'),
  });

  const publishMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/policies/${id}/publish`, { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.policies.all() }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/policies/${id}`, { method: 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.policies.all() }),
  });

  const items = query.data?.items ?? [];

  return (
    <DashboardShell title="Policy Management">
      <PageHeader
        title="Policy Library"
        description="Manage versioned organization policies. Published versions are immutable and drive deterministic request evaluations."
        actions={
          <Link
            href="/policies/new"
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <Plus className="h-3.5 w-3.5" /> New Policy
          </Link>
        }
      />

      {deleteMutation.isError && (
        <div
          className="mb-4 rounded-xl border px-3 py-2 text-xs font-medium"
          style={{
            borderColor: 'var(--status-reject)',
            backgroundColor: 'var(--status-reject-bg)',
            color: 'var(--status-reject)',
          }}
          role="alert"
        >
          {deleteMutation.error instanceof Error
            ? deleteMutation.error.message
            : 'Failed to delete policy.'}
        </div>
      )}

      {query.isLoading ? (
        <LoadingState label="Loading policies…" />
      ) : query.isError ? (
        <ErrorState message="Failed to load policies." onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No policies yet"
          description="Create a policy manually, use a template, or import from an uploaded company document."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {items.map((pol) => {
            const ver = pol.activeVersion ?? pol.latestVersion;
            const limit = ver?.rulesJson.maxAutoApproveMinor ?? 0;
            const curr = ver?.rulesJson.currencyCode ?? 'USD';
            return (
              <div
                key={pol.id}
                className="rounded-[var(--radius-lg)] border p-4 space-y-3"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs" style={{ color: 'var(--accent-primary)' }}>
                      {pol.code} · v{ver?.versionNumber ?? 1}
                    </p>
                    <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {pol.title}
                    </h3>
                  </div>
                  <StatusBadge status={pol.status} />
                </div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Category: <span className="capitalize">{pol.category}</span> · Auto-approve limit:{' '}
                  <span className="font-mono">{formatMoney(limit, curr)}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/policies/${pol.id}`}
                    className="rounded-[var(--radius-md)] border px-3 py-1 text-xs font-medium"
                    style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                  >
                    Open Editor &amp; Test
                  </Link>
                  {pol.status === 'draft' && (
                    <button
                      type="button"
                      onClick={() => publishMutation.mutate(pol.id)}
                      className="rounded-[var(--radius-md)] px-3 py-1 text-xs font-semibold text-white"
                      style={{ backgroundColor: 'var(--status-approved)' }}
                    >
                      Publish
                    </button>
                  )}
                  <DeleteButton
                    ariaLabel={`Delete policy ${pol.code}`}
                    pending={deleteMutation.isPending && deleteMutation.variables === pol.id}
                    onConfirm={() => deleteMutation.mutate(pol.id)}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
