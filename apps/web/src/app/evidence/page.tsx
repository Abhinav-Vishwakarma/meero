'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Download, Plus, UploadCloud, XCircle } from 'lucide-react';
import React, { useRef, useState } from 'react';
import {
  DeleteButton,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiDownload, apiFetch, apiUpload } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface EvidenceRow {
  id: string;
  sourceType: string;
  authorityLevel: number;
  status: string;
  updatedAt: string;
  currentVersion: {
    originalFilename: string;
    mimeType: string;
    scanStatus: string;
    extractedDataJson: { label?: string; summary?: string };
  } | null;
}

export default function EvidencePage(): React.ReactElement {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [showManual, setShowManual] = useState(false);
  const [label, setLabel] = useState('');
  const [summary, setSummary] = useState('');
  const [sourceType, setSourceType] = useState('internal_record');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: queryKeys.evidence.all(),
    queryFn: () => apiFetch<{ items: EvidenceRow[] }>('/api/v1/evidence'),
  });

  const manualMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/v1/evidence', {
        method: 'POST',
        body: { label, summary, sourceType, receiptPresent: true },
      }),
    onSuccess: () => {
      setLabel('');
      setSummary('');
      setShowManual(false);
      void qc.invalidateQueries({ queryKey: queryKeys.evidence.all() });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/evidence/${id}/verify`, { method: 'POST', body: {} }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.evidence.all() }),
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/evidence/${id}/reject`, { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.evidence.all() }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/evidence/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setError(null);
      void qc.invalidateQueries({ queryKey: queryKeys.evidence.all() });
    },
    onError: (err: unknown) => {
      setError(err instanceof Error ? err.message : 'Failed to delete evidence.');
    },
  });

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('label', file.name);
      await apiUpload('/api/v1/evidence', fd);
      void qc.invalidateQueries({ queryKey: queryKeys.evidence.all() });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const items = query.data?.items ?? [];

  return (
    <DashboardShell title="Evidence Management">
      <PageHeader
        title="Evidence Management"
        description="Uploads start as unverified until validated and verified by an authorized reviewer or authoritative system."
        actions={
          <div className="flex gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.csv,.json"
              onChange={(e) => {
                void handleUpload(e.target.files?.[0]);
                e.target.value = '';
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <UploadCloud className="h-3.5 w-3.5" />
              {uploading ? 'Uploading…' : 'Upload File'}
            </button>
            <button
              type="button"
              onClick={() => setShowManual((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              <Plus className="h-3.5 w-3.5" />
              Manual Record
            </button>
          </div>
        }
      />

      {error && (
        <p className="mb-4 text-xs font-medium" style={{ color: 'var(--status-rejected)' }}>
          {error}
        </p>
      )}

      {showManual && (
        <div
          className="mb-6 rounded-[var(--radius-lg)] border p-4 space-y-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Evidence label (e.g., Invoice #4421)"
              className="rounded-[var(--radius-md)] border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
            />
            <select
              value={sourceType}
              onChange={(e) => setSourceType(e.target.value)}
              className="rounded-[var(--radius-md)] border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
            >
              <option value="internal_record">Internal Record</option>
              <option value="authoritative_system">Authoritative System</option>
              <option value="verified_upload">Verified Upload</option>
              <option value="user_claim">User Claim</option>
            </select>
          </div>
          <textarea
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Record details / extracted facts…"
            rows={2}
            className="w-full rounded-[var(--radius-md)] border px-3 py-2 text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
          />
          <button
            type="button"
            disabled={!label.trim() || !summary.trim() || manualMutation.isPending}
            onClick={() => manualMutation.mutate()}
            className="rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            Save Evidence Record
          </button>
        </div>
      )}

      {query.isLoading ? (
        <LoadingState label="Loading evidence records…" />
      ) : query.isError ? (
        <ErrorState message="Failed to load evidence." onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No evidence items yet"
          description="Upload supporting receipts or create a manual evidence record above."
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-[var(--radius-lg)] border p-4"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {item.currentVersion?.extractedDataJson.label ??
                      item.currentVersion?.originalFilename ??
                      'Evidence Record'}
                  </p>
                  <StatusBadge status={item.status} />
                </div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Source: <span className="font-mono">{item.sourceType}</span> · Authority:{' '}
                  <span className="font-mono">{item.authorityLevel}/100</span>
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {item.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => verifyMutation.mutate(item.id)}
                      className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border px-2.5 py-1 text-xs font-medium"
                      style={{ borderColor: 'var(--status-approved)', color: 'var(--status-approved)' }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => rejectMutation.mutate(item.id)}
                      className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border px-2.5 py-1 text-xs font-medium"
                      style={{ borderColor: 'var(--status-rejected)', color: 'var(--status-rejected)' }}
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() =>
                    void apiDownload(
                      `/api/v1/evidence/${item.id}/download`,
                      item.currentVersion?.originalFilename ?? 'evidence.bin',
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border px-2.5 py-1 text-xs font-medium"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                >
                  <Download className="h-3.5 w-3.5" /> Download
                </button>
                <DeleteButton
                  ariaLabel="Delete evidence item"
                  pending={deleteMutation.isPending && deleteMutation.variables === item.id}
                  onConfirm={() => deleteMutation.mutate(item.id)}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
