'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Loader2, X } from 'lucide-react';
import React, { useState } from 'react';
import { apiFetch } from '@/lib/api-client';

interface PolicyItem {
  id: string;
  code: string;
  title: string;
  category: string;
  status: string;
  versions?: Array<{
    contentMarkdown: string;
    rulesJson: Record<string, unknown>;
  }>;
}

export function PolicyChatCard({
  mode,
  onClose,
}: {
  mode: 'create' | 'edit';
  onClose: () => void;
}): React.ReactElement {
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('POL-CUSTOM-01');
  const [category, setCategory] = useState('refund');
  const [bodyText, setBodyText] = useState('');
  const [selectedPolicyId, setSelectedPolicyId] = useState('');
  const [refundWindowDays, setRefundWindowDays] = useState('14');
  const [maxAmount, setMaxAmount] = useState('50000');
  const [currencyCode, setCurrencyCode] = useState<'INR' | 'USD'>('INR');
  const [requiresReceipt, setRequiresReceipt] = useState(true);
  const [showDiff, setShowDiff] = useState(false);
  const [publishedMsg, setPublishedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const policiesQuery = useQuery({
    queryKey: ['policies', 'list'],
    queryFn: () => apiFetch<{ items: PolicyItem[] }>('/api/v1/policies'),
    enabled: mode === 'edit',
  });

  const selectedPolicy = (policiesQuery.data?.items ?? []).find((p) => p.id === selectedPolicyId);
  const currentRules = (selectedPolicy?.versions?.[0]?.rulesJson ?? {}) as Record<string, unknown>;
  const oldDays = Number(currentRules.maxDaysSinceTransaction ?? 14);
  const oldMax = Number(currentRules.maxAutoApproveMinor ?? 50_000) / 100;

  const createMut = useMutation({
    mutationFn: async () => {
      const created = await apiFetch<{ id: string }>('/api/v1/policies', {
        method: 'POST',
        body: {
          code: code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '-'),
          title: title.trim() || 'Untitled Policy',
          category,
          contentMarkdown:
            bodyText.trim() ||
            `# ${title.trim() || 'Policy'}\n\n- Maximum window: ${refundWindowDays} days\n- Auto-approve limit: $${maxAmount}`,
          rules: {
            maxAutoApproveMinor: Math.max(0, Math.round(Number.parseFloat(maxAmount || '0') * 100)),
            currencyCode,
            requiresReceipt,
            allowExceptions: true,
          },
        },
      });
      return apiFetch(`/api/v1/policies/${created.id}/publish`, { method: 'POST' });
    },
    onSuccess: () => {
      setPublishedMsg('Policy created and published as active immutable version.');
      setError(null);
      void qc.invalidateQueries({ queryKey: ['policies'] });
    },
    onError: (e: unknown) => setError(e instanceof Error ? e.message : 'Policy creation failed.'),
  });

  const editPublishMut = useMutation({
    mutationFn: async () => {
      if (!selectedPolicyId) throw new Error('Select a policy to edit.');
      const nextDays = Math.max(1, Number.parseInt(refundWindowDays || '14', 10));
      const nextMaxMinor = Math.max(0, Math.round(Number.parseFloat(maxAmount || '0') * 100));
      const nextMarkdown =
        bodyText.trim() ||
        `# ${selectedPolicy?.title ?? 'Policy'}\n\nUpdated window: ${nextDays} calendar days.\nAuto-approve limit: ${nextMaxMinor / 100}.`;

      await apiFetch(`/api/v1/policies/${selectedPolicyId}`, {
        method: 'PATCH',
        body: {
          contentMarkdown: nextMarkdown,
          rules: {
            maxAutoApproveMinor: nextMaxMinor,
            currencyCode,
            requiresReceipt,
            allowExceptions: true,
            notes: `maxDaysSinceTransaction=${nextDays}`,
          },
        },
      });
      return apiFetch(`/api/v1/policies/${selectedPolicyId}/publish`, { method: 'POST' });
    },
    onSuccess: () => {
      setPublishedMsg('New immutable policy version published and queued for Qdrant indexing.');
      setError(null);
      setShowDiff(false);
      void qc.invalidateQueries({ queryKey: ['policies'] });
    },
    onError: (e: unknown) => setError(e instanceof Error ? e.message : 'Policy update failed.'),
  });

  return (
    <div
      className="rounded-2xl border p-4 space-y-3 backdrop-blur-md"
      style={{
        borderColor: 'var(--border)',
        backgroundColor: 'color-mix(in srgb, var(--surface) 88%, transparent)',
        color: 'var(--text-primary)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">
            {mode === 'create' ? 'Create Policy (/policy-create)' : 'Edit Policy (/policy-edit)'}
          </h3>
          <p className="text-[11px] opacity-65">
            Plain-language rule editor · Never publishes without confirmation · Immutable versions
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close policy card" className="h-7 w-7 inline-flex items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10">
          <X className="h-4 w-4" />
        </button>
      </div>

      {publishedMsg ? (
        <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--status-approve)' }}>
          <CheckCircle2 className="h-4 w-4" />
          <span>{publishedMsg}</span>
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          {mode === 'edit' ? (
            <label className="space-y-1 block text-[11px]">
              <span className="opacity-75">Select Active Policy</span>
              <select
                value={selectedPolicyId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedPolicyId(id);
                  const found = (policiesQuery.data?.items ?? []).find((p) => p.id === id);
                  if (found?.versions?.[0]) {
                    setBodyText(found.versions[0].contentMarkdown);
                    const r = found.versions[0].rulesJson as Record<string, unknown>;
                    if (r.maxAutoApproveMinor !== undefined) {
                      setMaxAmount(String(Number(r.maxAutoApproveMinor) / 100));
                    }
                    if (r.currencyCode === 'INR' || r.currencyCode === 'USD') {
                      setCurrencyCode(r.currencyCode);
                    }
                    if (typeof r.requiresReceipt === 'boolean') {
                      setRequiresReceipt(r.requiresReceipt);
                    }
                  }
                }}
                className="w-full rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
              >
                <option value="">Choose a policy…</option>
                {(policiesQuery.data?.items ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.title} ({p.status})
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-3 text-[11px]">
              <label className="space-y-1 sm:col-span-2">
                <span className="opacity-75">Policy Name</span>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Customer Refund Policy"
                  className="w-full rounded-xl border px-3 py-2 text-xs"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                />
              </label>
              <label className="space-y-1">
                <span className="opacity-75">Code</span>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-xs font-mono"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                />
              </label>
            </div>
          )}

          <div className="grid gap-2.5 sm:grid-cols-3 text-[11px]">
            <label className="space-y-1">
              <span className="opacity-75">Window (Days)</span>
              <input
                type="number"
                min="1"
                value={refundWindowDays}
                onChange={(e) => setRefundWindowDays(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
              />
            </label>
            <label className="space-y-1">
              <span className="opacity-75">Auto-Approve Limit</span>
              <input
                type="number"
                min="0"
                value={maxAmount}
                onChange={(e) => setMaxAmount(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
              />
            </label>
            <label className="space-y-1">
              <span className="opacity-75">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
              >
                <option value="refund">Refund</option>
                <option value="expense">Expense</option>
                <option value="payment_verification">Vendor Payment</option>
              </select>
            </label>
          </div>

          <label className="inline-flex items-center gap-2 text-[11px]">
            <input
              type="checkbox"
              checked={requiresReceipt}
              onChange={(e) => setRequiresReceipt(e.target.checked)}
            />
            Require verified supporting receipt / evidence
          </label>

          <label className="space-y-1 block text-[11px]">
            <span className="opacity-75">Policy Text (Markdown)</span>
            <textarea
              rows={3}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              placeholder="Write policy rules or paste updated policy text..."
              className="w-full rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
            />
          </label>

          {mode === 'edit' && showDiff && selectedPolicy && (
            <div className="rounded-xl border p-3 space-y-1 font-mono text-[11px]" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)' }}>
              <p className="font-semibold text-xs font-sans mb-1">Proposed Version Changes</p>
              <p>
                Window: <span className="line-through text-rose-400">{oldDays}d</span> →{' '}
                <span className="text-emerald-400">{refundWindowDays}d</span>
              </p>
              <p>
                Limit: <span className="line-through text-rose-400">{oldMax}</span> →{' '}
                <span className="text-emerald-400">{maxAmount}</span>
              </p>
            </div>
          )}

          {error && <p className="text-[11px]" style={{ color: 'var(--status-reject)' }}>{error}</p>}

          <div className="flex justify-end gap-2">
            {mode === 'edit' && !showDiff ? (
              <button
                type="button"
                disabled={!selectedPolicyId}
                onClick={() => setShowDiff(true)}
                className="rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Review Diff
              </button>
            ) : (
              <button
                type="button"
                disabled={createMut.isPending || editPublishMut.isPending}
                onClick={() => (mode === 'create' ? createMut.mutate() : editPublishMut.mutate())}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                style={{ backgroundColor: 'var(--status-approve)' }}
              >
                {(createMut.isPending || editPublishMut.isPending) && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                Confirm &amp; Publish Version
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
