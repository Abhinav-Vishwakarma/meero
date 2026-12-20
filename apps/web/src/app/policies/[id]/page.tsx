'use client';

import type { DecisionEvaluationOutput } from '@meero/contracts';
import { DecisionSummaryCard } from '@meero/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { DeleteButton, ErrorState, LoadingState, PageHeader, StatusBadge } from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface PolicyDetail {
  id: string;
  code: string;
  title: string;
  category: string;
  status: string;
  activeVersionId: string | null;
  versions: Array<{
    id: string;
    versionNumber: number;
    contentMarkdown: string;
    rulesJson: { maxAutoApproveMinor?: number; requiresReceipt?: boolean };
    publishedAt: string | null;
  }>;
}

export default function PolicyDetailPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [content, setContent] = useState('');
  const [maxUsd, setMaxUsd] = useState('500');
  const [requiresReceipt, setRequiresReceipt] = useState(true);
  const [testAmount, setTestAmount] = useState('250');
  const [testReceipt, setTestReceipt] = useState(true);
  const [testResult, setTestResult] = useState<DecisionEvaluationOutput | null>(null);

  const query = useQuery({
    queryKey: queryKeys.policies.detail(id),
    queryFn: () => apiFetch<PolicyDetail>(`/api/v1/policies/${id}`),
  });

  useEffect(() => {
    const latest = query.data?.versions[0];
    if (latest) {
      setContent(latest.contentMarkdown);
      setMaxUsd(String((latest.rulesJson.maxAutoApproveMinor ?? 50_000) / 100));
      setRequiresReceipt(latest.rulesJson.requiresReceipt ?? true);
    }
  }, [query.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/v1/policies/${id}`, {
        method: 'PATCH',
        body: {
          contentMarkdown: content,
          rules: {
            maxAutoApproveMinor: Math.max(0, Math.round(Number.parseFloat(maxUsd || '0') * 100)),
            currencyCode: 'USD',
            requiresReceipt,
            allowExceptions: true,
          },
        },
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.policies.detail(id) }),
  });

  const publishMutation = useMutation({
    mutationFn: () => apiFetch(`/api/v1/policies/${id}/publish`, { method: 'POST' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.policies.detail(id) });
      void qc.invalidateQueries({ queryKey: queryKeys.policies.all() });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => apiFetch(`/api/v1/policies/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.policies.all() });
      router.push('/policies');
    },
  });

  const testMutation = useMutation({
    mutationFn: () =>
      apiFetch<DecisionEvaluationOutput>(`/api/v1/policies/${id}/test`, {
        method: 'POST',
        body: {
          amountMinor: Math.round(Number.parseFloat(testAmount || '0') * 100),
          currencyCode: 'USD',
          hasReceipt: testReceipt,
        },
      }),
    onSuccess: (res) => setTestResult(res),
  });

  if (query.isLoading) return <DashboardShell title="Policy Editor"><LoadingState /></DashboardShell>;
  if (query.isError || !query.data) {
    return <DashboardShell title="Policy Editor"><ErrorState message="Policy not found." /></DashboardShell>;
  }

  const pol = query.data;

  return (
    <DashboardShell title={`Policy · ${pol.code}`}>
      <PageHeader
        title={pol.title}
        backHref="/policies"
        backLabel="Back to Policies"
        description={`Code: ${pol.code} · Category: ${pol.category} · ${pol.versions.length} version(s)`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={pol.status} />
            <button
              type="button"
              onClick={() => saveMutation.mutate()}
              className="rounded-full border px-4 py-1.5 text-xs font-semibold"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              Save New Version
            </button>
            <button
              type="button"
              onClick={() => publishMutation.mutate()}
              className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--status-approved)' }}
            >
              Publish Latest
            </button>
            <DeleteButton
              ariaLabel={`Delete policy ${pol.code}`}
              pending={deleteMutation.isPending}
              onConfirm={() => deleteMutation.mutate()}
            />
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div
          className="lg:col-span-2 rounded-[var(--radius-xl)] border p-5 space-y-4"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                Auto-Approve Limit (USD)
              </label>
              <input
                type="number"
                value={maxUsd}
                onChange={(e) => setMaxUsd(e.target.value)}
                className="w-full rounded-[var(--radius-md)] border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
              />
            </div>
            <label className="flex items-center gap-2 pt-5 text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
              <input
                type="checkbox"
                checked={requiresReceipt}
                onChange={(e) => setRequiresReceipt(e.target.checked)}
              />
              Require verified receipt
            </label>
          </div>
          <textarea
            rows={12}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full rounded-[var(--radius-md)] border px-3 py-2 font-mono text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
          />
        </div>

        <div className="space-y-4">
          <div
            className="rounded-[var(--radius-xl)] border p-4 space-y-3"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          >
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Test Policy Against Sample Case
            </h3>
            <input
              type="number"
              value={testAmount}
              onChange={(e) => setTestAmount(e.target.value)}
              placeholder="Amount USD"
              className="w-full rounded-[var(--radius-md)] border px-3 py-1.5 text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
            />
            <label className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-primary)' }}>
              <input type="checkbox" checked={testReceipt} onChange={(e) => setTestReceipt(e.target.checked)} />
              Includes verified receipt
            </label>
            <button
              type="button"
              onClick={() => testMutation.mutate()}
              className="w-full rounded-full py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Run Evaluation
            </button>
            {testResult && (
              <DecisionSummaryCard
                decision={testResult.decision}
                reasonSummary={testResult.reasonSummary}
                reasonCodes={testResult.reasonCodes}
                riskLevel={testResult.riskLevel}
                policyVersionIds={testResult.policyVersionIds}
                evidenceVersionIds={testResult.evidenceVersionIds}
                simulated
              />
            )}
          </div>

          <div
            className="rounded-[var(--radius-xl)] border p-4 space-y-2"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          >
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Immutable Versions
            </h3>
            {pol.versions.map((v) => (
              <div key={v.id} className="flex items-center justify-between text-xs">
                <span className="font-mono" style={{ color: 'var(--text-primary)' }}>
                  v{v.versionNumber}
                </span>
                <span style={{ color: 'var(--text-secondary)' }}>
                  {v.publishedAt ? 'Published' : 'Draft'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
