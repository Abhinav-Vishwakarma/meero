'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { Suspense, useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface Template {
  id: string;
  code: string;
  title: string;
  category: string;
  contentMarkdown: string;
  rules: { maxAutoApproveMinor: number; currencyCode: string; requiresReceipt: boolean };
}

function NewPolicyForm(): React.ReactElement {
  const router = useRouter();
  const qc = useQueryClient();
  const searchParams = useSearchParams();
  const sourceDocId = searchParams.get('sourceDocId');

  const [code, setCode] = useState('POL-CUSTOM-001');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('expense');
  const [maxUsd, setMaxUsd] = useState('500');
  const [requiresReceipt, setRequiresReceipt] = useState(true);
  const [contentMarkdown, setContentMarkdown] = useState(
    '# New Policy\n\n- Define thresholds, required evidence, and escalation rules.',
  );
  const [sourceText, setSourceText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const templatesQuery = useQuery({
    queryKey: queryKeys.policies.templates(),
    queryFn: () => apiFetch<{ items: Template[] }>('/api/v1/policy-templates'),
  });

  const docQuery = useQuery({
    queryKey: queryKeys.documents.detail(sourceDocId ?? 'none'),
    queryFn: () =>
      apiFetch<{ title: string; versions: Array<{ extractedText: string }> }>(
        `/api/v1/documents/${sourceDocId}`,
      ),
    enabled: Boolean(sourceDocId),
  });

  useEffect(() => {
    if (docQuery.data) {
      setTitle(docQuery.data.title);
      setSourceText(docQuery.data.versions[0]?.extractedText ?? '');
    }
  }, [docQuery.data]);

  const draftMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ contentMarkdown: string; rules: { maxAutoApproveMinor?: number; requiresReceipt?: boolean } }>(
        '/api/v1/policies/generate-draft',
        { method: 'POST', body: { title: title || 'Imported Policy', category, sourceText } },
      ),
    onSuccess: (res) => {
      setContentMarkdown(res.contentMarkdown);
      if (res.rules.maxAutoApproveMinor !== undefined) {
        setMaxUsd(String(res.rules.maxAutoApproveMinor / 100));
      }
      if (res.rules.requiresReceipt !== undefined) {
        setRequiresReceipt(res.rules.requiresReceipt);
      }
    },
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ id: string }>('/api/v1/policies', {
        method: 'POST',
        body: {
          code: code.trim().toUpperCase(),
          title: title.trim(),
          category,
          contentMarkdown,
          rules: {
            maxAutoApproveMinor: Math.max(0, Math.round(Number.parseFloat(maxUsd || '0') * 100)),
            currencyCode: 'USD',
            requiresReceipt,
            allowExceptions: true,
          },
          ...(sourceDocId ? { sourceDocumentId: sourceDocId } : {}),
        },
      }),
    onSuccess: (created) => {
      void qc.invalidateQueries({ queryKey: queryKeys.policies.all() });
      router.push(`/policies/${created.id}`);
    },
    onError: (err: unknown) => {
      setError(err instanceof Error ? err.message : 'Failed to create policy.');
    },
  });

  return (
    <DashboardShell title="Create Policy">
      <PageHeader
        backHref="/policies"
        backLabel="Back to Policies"
        title="Create Policy"
        description="Start from scratch, pick a template, or extract a draft from uploaded company documents. Drafts never activate without publishing."
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {(templatesQuery.data?.items ?? []).map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => {
              setCode(tpl.code.replace('TPL', String(Math.floor(Math.random() * 900) + 100)));
              setTitle(tpl.title);
              setCategory(tpl.category);
              setMaxUsd(String(tpl.rules.maxAutoApproveMinor / 100));
              setRequiresReceipt(tpl.rules.requiresReceipt);
              setContentMarkdown(tpl.contentMarkdown);
            }}
            className="rounded-full border px-3 py-1 text-xs font-medium hover:bg-[var(--surface-hover)]"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }}
          >
            Use template: {tpl.title}
          </button>
        ))}
      </div>

      <div
        className="space-y-4 rounded-[var(--radius-xl)] border p-6"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Policy Code
            </label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full rounded-[var(--radius-md)] border px-3 py-2 text-xs font-mono"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Title
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Employee Expense Policy"
              className="w-full rounded-[var(--radius-md)] border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-[var(--radius-md)] border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
            >
              <option value="expense">Expense</option>
              <option value="refund">Refund</option>
              <option value="purchase">Purchase</option>
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Auto-Approve Limit (USD)
            </label>
            <input
              type="number"
              min="0"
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
            Require verified receipt / invoice
          </label>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Source Text for Draft Extraction (Optional)
          </label>
          <textarea
            rows={3}
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            placeholder="Paste policy excerpt or import from Company Documents…"
            className="w-full rounded-[var(--radius-md)] border px-3 py-2 text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
          />
          <button
            type="button"
            disabled={sourceText.trim().length < 10 || draftMutation.isPending}
            onClick={() => draftMutation.mutate()}
            className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border px-3 py-1.5 text-xs font-medium disabled:opacity-40"
            style={{ borderColor: 'var(--border)', color: 'var(--accent-primary)' }}
          >
            <Sparkles className="h-3.5 w-3.5" /> Generate Draft Rules
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
            Policy Markdown
          </label>
          <textarea
            rows={8}
            value={contentMarkdown}
            onChange={(e) => setContentMarkdown(e.target.value)}
            className="w-full rounded-[var(--radius-md)] border px-3 py-2 font-mono text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
          />
        </div>

        {error && (
          <p className="text-xs font-medium" style={{ color: 'var(--status-rejected)' }}>
            {error}
          </p>
        )}

        <button
          type="button"
          disabled={!title.trim() || !code.trim() || createMutation.isPending}
          onClick={() => createMutation.mutate()}
          className="rounded-full px-5 py-2 text-xs font-semibold text-white disabled:opacity-40"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          Save Draft Policy
        </button>
      </div>
    </DashboardShell>
  );
}

export default function NewPolicyPage(): React.ReactElement {
  return (
    <Suspense fallback={<DashboardShell title="Create Policy"><p className="text-xs">Loading…</p></DashboardShell>}>
      <NewPolicyForm />
    </Suspense>
  );
}
