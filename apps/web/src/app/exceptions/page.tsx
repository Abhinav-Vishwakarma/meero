'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus } from 'lucide-react';
import React, { useState } from 'react';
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

interface ExceptionRow {
  id: string;
  policyCode: string;
  policyTitle: string;
  beneficiaryLabel: string;
  justification: string;
  maxAmountMinor: number | null;
  currencyCode: string;
  status: string;
  validTo: string;
}

export default function ExceptionsPage(): React.ReactElement {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [policyId, setPolicyId] = useState('');
  const [beneficiaryLabel, setBeneficiaryLabel] = useState('');
  const [justification, setJustification] = useState('');
  const [maxUsd, setMaxUsd] = useState('1000');

  const query = useQuery({
    queryKey: queryKeys.exceptions.all(),
    queryFn: () => apiFetch<{ items: ExceptionRow[] }>('/api/v1/exceptions'),
  });
  const policiesQuery = useQuery({
    queryKey: queryKeys.policies.all(),
    queryFn: () => apiFetch<{ items: Array<{ id: string; code: string; title: string }> }>('/api/v1/policies'),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/v1/exceptions', {
        method: 'POST',
        body: {
          policyId,
          beneficiaryScope: 'department',
          beneficiaryLabel,
          justification,
          maxAmountMinor: Math.round(Number.parseFloat(maxUsd || '0') * 100),
          currencyCode: 'USD',
          validFrom: new Date().toISOString(),
          validTo: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
        },
      }),
    onSuccess: () => {
      setShowForm(false);
      setBeneficiaryLabel('');
      setJustification('');
      void qc.invalidateQueries({ queryKey: queryKeys.exceptions.all() });
    },
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/exceptions/${id}/approve`, { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.exceptions.all() }),
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/exceptions/${id}/revoke`, { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.exceptions.all() }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/exceptions/${id}`, { method: 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.exceptions.all() }),
  });

  const items = query.data?.items ?? [];

  return (
    <DashboardShell title="Exception Register">
      <PageHeader
        title="Policy Exceptions"
        description="Time-bound, auditable waivers approved by authorized leaders. Never inferred from verbal claims."
        actions={
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <Plus className="h-3.5 w-3.5" /> Request Exception
          </button>
        }
      />

      {(deleteMutation.isError || createMutation.isError || approveMutation.isError || revokeMutation.isError) && (
        <div
          className="mb-4 rounded-xl border px-3 py-2 text-xs font-medium"
          style={{
            borderColor: 'var(--status-reject)',
            backgroundColor: 'var(--status-reject-bg)',
            color: 'var(--status-reject)',
          }}
          role="alert"
        >
          {(deleteMutation.error ?? createMutation.error ?? approveMutation.error ?? revokeMutation.error) instanceof Error
            ? ((deleteMutation.error ?? createMutation.error ?? approveMutation.error ?? revokeMutation.error) as Error).message
            : 'Exception action failed.'}
        </div>
      )}

      {showForm && (
        <div
          className="mb-5 rounded-[var(--radius-lg)] border p-4 space-y-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <select
              value={policyId}
              onChange={(e) => setPolicyId(e.target.value)}
              className="rounded-[var(--radius-md)] border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
            >
              <option value="">Select policy…</option>
              {(policiesQuery.data?.items ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.title}
                </option>
              ))}
            </select>
            <input
              value={beneficiaryLabel}
              onChange={(e) => setBeneficiaryLabel(e.target.value)}
              placeholder="Beneficiary / Team"
              className="rounded-[var(--radius-md)] border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
            />
            <input
              type="number"
              value={maxUsd}
              onChange={(e) => setMaxUsd(e.target.value)}
              placeholder="Cap USD"
              className="rounded-[var(--radius-md)] border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
            />
          </div>
          <textarea
            rows={2}
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
            placeholder="Business justification…"
            className="w-full rounded-[var(--radius-md)] border px-3 py-2 text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
          />
          <button
            type="button"
            disabled={!policyId || !beneficiaryLabel.trim() || !justification.trim() || createMutation.isPending}
            onClick={() => createMutation.mutate()}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white transition-opacity disabled:opacity-40"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            {createMutation.isPending && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
            {createMutation.isPending ? 'Submitting…' : 'Submit Exception Request'}
          </button>
        </div>
      )}

      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message="Failed to load exceptions." onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState title="No exceptions registered" description="Active and pending policy exceptions appear here." />
      ) : (
        <div className="space-y-2.5">
          {items.map((ex) => (
            <div
              key={ex.id}
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-[var(--radius-lg)] border p-4"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs" style={{ color: 'var(--accent-primary)' }}>
                    {ex.policyCode}
                  </span>
                  <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {ex.beneficiaryLabel}
                  </span>
                  <StatusBadge status={ex.status} />
                </div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {ex.justification} · Cap:{' '}
                  {ex.maxAmountMinor !== null ? formatMoney(ex.maxAmountMinor, ex.currencyCode) : 'N/A'} ·
                  Expires {new Date(ex.validTo).toLocaleDateString()}
                </p>
              </div>
              <div className="flex gap-2">
                {ex.status === 'pending' && (
                  <button
                    type="button"
                    disabled={approveMutation.isPending && approveMutation.variables === ex.id}
                    onClick={() => approveMutation.mutate(ex.id)}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white transition-opacity disabled:opacity-50"
                    style={{ backgroundColor: 'var(--status-approved)' }}
                  >
                    {approveMutation.isPending && approveMutation.variables === ex.id && (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    )}
                    {approveMutation.isPending && approveMutation.variables === ex.id ? 'Approving…' : 'Approve'}
                  </button>
                )}
                {ex.status === 'active' && (
                  <button
                    type="button"
                    disabled={revokeMutation.isPending && revokeMutation.variables === ex.id}
                    onClick={() => revokeMutation.mutate(ex.id)}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-opacity disabled:opacity-50"
                    style={{ borderColor: 'var(--status-rejected)', color: 'var(--status-rejected)' }}
                  >
                    {revokeMutation.isPending && revokeMutation.variables === ex.id && (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    )}
                    {revokeMutation.isPending && revokeMutation.variables === ex.id ? 'Revoking…' : 'Revoke'}
                  </button>
                )}
                <DeleteButton
                  ariaLabel={`Delete exception ${ex.policyCode}`}
                  pending={deleteMutation.isPending && deleteMutation.variables === ex.id}
                  onConfirm={() => deleteMutation.mutate(ex.id)}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
