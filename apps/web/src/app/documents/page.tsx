'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  CheckCircle2,
  Download,
  FileText,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import Link from 'next/link';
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

interface DocumentRow {
  id: string;
  title: string;
  category: string;
  tags: string[];
  status: string;
  updatedAt: string;
  currentVersion: {
    originalFilename: string;
    mimeType: string;
    byteSize: number;
    storageDriver: string;
    extractedText: string;
    extractedFactsJson: {
      detectedThresholds?: string[];
      requiresReceipt?: boolean;
      candidateCategory?: string;
      untrustedDataNotice?: string;
    };
    processingError: string | null;
  } | null;
  indexingState?: {
    status: string;
    indexedChunkCount: number;
    embeddedChunkCount: number;
    lastIndexedAt: string | null;
    lastError: string | null;
  } | null;
}

const CATEGORIES = [
  'company_policy',
  'employee_handbook',
  'refund_policy',
  'expense_policy',
  'financial_approval',
  'procurement_policy',
  'hr_policy',
  'security_policy',
  'sop',
  'other',
];

export default function DocumentsPage(): React.ReactElement {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('expense_policy');
  const [tags, setTags] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [approvingAll, setApprovingAll] = useState(false);
  const [approveProgress, setApproveProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedDoc, setSelectedDoc] = useState<DocumentRow | null>(null);
  const [search, setSearch] = useState('');

  const query = useQuery({
    queryKey: queryKeys.documents.all(),
    queryFn: () => apiFetch<{ items: DocumentRow[] }>('/api/v1/documents'),
  });

  const approveMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/documents/${id}/approve`, { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.documents.all() }),
  });
  const archiveMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/documents/${id}/archive`, { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.documents.all() }),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/documents/${id}`, { method: 'DELETE' }),
    onSuccess: (_res, id) => {
      setError(null);
      setApproveProgress('Document deleted.');
      if (selectedDoc?.id === id) setSelectedDoc(null);
      void qc.invalidateQueries({ queryKey: queryKeys.documents.all() });
    },
    onError: (err: unknown) => {
      setError(err instanceof Error ? err.message : 'Failed to delete document.');
    },
  });
  const retryMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/documents/${id}/retry`, { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.documents.all() }),
  });
  const reindexMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/documents/${id}/reindex`, { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.documents.all() }),
  });

  const uploadFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setError(null);
    setUploading(true);
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('title', title.trim() || file.name);
        fd.append('category', category);
        if (tags.trim()) fd.append('tags', tags.trim());
        await apiUpload('/api/v1/documents', fd);
      }
      setTitle('');
      setTags('');
      void qc.invalidateQueries({ queryKey: queryKeys.documents.all() });
      void qc.invalidateQueries({ queryKey: queryKeys.notifications.all() });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Document upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const pendingDocs = (query.data?.items ?? []).filter((d) => d.status === 'pending_review');

  const approveAllPending = async () => {
    if (pendingDocs.length === 0 || approvingAll) return;
    setError(null);
    setApprovingAll(true);
    try {
      for (let i = 0; i < pendingDocs.length; i++) {
        const doc = pendingDocs[i];
        if (!doc) continue;
        setApproveProgress(`Approving ${i + 1} / ${pendingDocs.length}…`);
        await apiFetch(`/api/v1/documents/${doc.id}/approve`, { method: 'POST' });
      }
      void qc.invalidateQueries({ queryKey: queryKeys.documents.all() });
      void qc.invalidateQueries({ queryKey: queryKeys.notifications.all() });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Approve all failed.');
    } finally {
      setApprovingAll(false);
      setApproveProgress(null);
    }
  };

  const items = (query.data?.items ?? []).filter((d) =>
    search.trim() ? d.title.toLowerCase().includes(search.toLowerCase()) : true,
  );

  return (
    <DashboardShell title="Company Documents">
      <PageHeader
        title="Company Documents & Knowledge Base"
        description="Upload policies, handbooks, and SOPs. Uploaded files are parsed as untrusted drafts and require human review before policy activation."
      />

      {/* Upload dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          void uploadFiles(Array.from(e.dataTransfer.files));
        }}
        className="mb-6 rounded-[var(--radius-xl)] border-2 border-dashed p-6 transition-colors space-y-4"
        style={{
          borderColor: dragActive ? 'var(--accent-primary)' : 'var(--border)',
          backgroundColor: dragActive ? 'var(--surface-elevated)' : 'var(--surface)',
        }}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Document title (optional)"
            className="rounded-[var(--radius-md)] border px-3 py-2 text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Document category"
            className="rounded-[var(--radius-md)] border px-3 py-2 text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="Tags (comma-separated)"
            className="rounded-[var(--radius-md)] border px-3 py-2 text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
          />
        </div>

        <div className="flex flex-col items-center gap-2 py-2 text-center">
          <UploadCloud className="h-7 w-7" style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
          <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
            {uploading ? 'Uploading & extracting text…' : 'Drag & drop PDF, DOCX, MD, TXT, CSV, or images'}
          </p>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept=".pdf,.docx,.txt,.md,.csv,.json,.png,.jpg,.jpeg,.webp"
            onChange={(e) => {
              void uploadFiles(Array.from(e.target.files ?? []));
              e.target.value = '';
            }}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            Choose Files
          </button>
          {error && (
            <p className="text-xs font-medium" style={{ color: 'var(--status-rejected)' }}>
              {error}
            </p>
          )}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search company documents…"
          className="w-full max-w-xs rounded-[var(--radius-md)] border px-3 py-1.5 text-xs"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }}
        />
        {pendingDocs.length > 0 && (
          <button
            type="button"
            disabled={approvingAll}
            onClick={() => void approveAllPending()}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            style={{ backgroundColor: 'var(--status-approved)' }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {approveProgress ?? `Approve All (${pendingDocs.length})`}
          </button>
        )}
      </div>

      {query.isLoading ? (
        <LoadingState label="Loading documents…" />
      ) : query.isError ? (
        <ErrorState message="Failed to load company documents." onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No company documents uploaded"
          description="Upload a policy document, employee handbook, or SOP above to begin ingestion."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-2 lg:col-span-2">
            {items.map((doc) => (
              <div
                key={doc.id}
                onClick={() => setSelectedDoc(doc)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && setSelectedDoc(doc)}
                className="cursor-pointer rounded-[var(--radius-lg)] border p-4 transition-colors hover:bg-[var(--surface-hover)]"
                style={{
                  borderColor:
                    selectedDoc?.id === doc.id ? 'var(--accent-primary)' : 'var(--border)',
                  backgroundColor: 'var(--surface)',
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <FileText className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {doc.title}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {doc.category.replace(/_/g, ' ')} ·{' '}
                        {doc.currentVersion
                          ? `${Math.max(1, Math.round(doc.currentVersion.byteSize / 1024))} KB · storage: ${doc.currentVersion.storageDriver}`
                          : 'No version'}
                        {doc.indexingState
                          ? ` · Qdrant: ${doc.indexingState.status} (${doc.indexingState.indexedChunkCount} chunks${doc.indexingState.embeddedChunkCount > 0 ? `, ${doc.indexingState.embeddedChunkCount} embedded` : ''})`
                          : ''}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={doc.status} />
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {doc.status === 'pending_review' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        approveMutation.mutate(doc.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border px-2.5 py-1 text-xs font-medium"
                      style={{
                        borderColor: 'var(--status-approved)',
                        color: 'var(--status-approved)',
                      }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </button>
                  )}
                  {doc.status === 'approved' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        reindexMutation.mutate(doc.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border px-2.5 py-1 text-xs font-medium"
                      style={{ borderColor: 'var(--accent-primary)', color: 'var(--accent-primary)' }}
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Reindex
                    </button>
                  )}
                  {doc.status === 'failed' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        retryMutation.mutate(doc.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border px-2.5 py-1 text-xs font-medium"
                      style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Retry
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void apiDownload(
                        `/api/v1/documents/${doc.id}/download`,
                        doc.currentVersion?.originalFilename ?? doc.title,
                      );
                    }}
                    className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border px-2.5 py-1 text-xs font-medium"
                    style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </button>
                  {doc.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        archiveMutation.mutate(doc.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-[var(--radius-md)] border px-2.5 py-1 text-xs font-medium"
                      style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                    >
                      <Archive className="h-3.5 w-3.5" /> Archive
                    </button>
                  )}
                  <Link
                    href={`/policies/new?sourceDocId=${doc.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 rounded-[var(--radius-md)] px-2.5 py-1 text-xs font-medium text-white"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    Import to Policy →
                  </Link>
                  <span onClick={(e) => e.stopPropagation()}>
                    <DeleteButton
                      ariaLabel={`Delete document ${doc.title}`}
                      pending={deleteMutation.isPending && deleteMutation.variables === doc.id}
                      onConfirm={() => {
                        setError(null);
                        setApproveProgress(null);
                        deleteMutation.mutate(doc.id);
                      }}
                    />
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Preview Drawer */}
          <div
            className="rounded-[var(--radius-lg)] border p-4 h-fit space-y-3"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          >
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Extracted Preview
            </h3>
            {selectedDoc?.currentVersion ? (
              <>
                <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {selectedDoc.currentVersion.originalFilename}
                </p>
                {selectedDoc.currentVersion.extractedFactsJson.detectedThresholds?.length ? (
                  <p className="text-xs" style={{ color: 'var(--text-primary)' }}>
                    <strong>Thresholds:</strong>{' '}
                    {selectedDoc.currentVersion.extractedFactsJson.detectedThresholds.join(', ')}
                  </p>
                ) : null}
                <pre
                  className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-[var(--radius-md)] border p-3 font-mono text-[11px]"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--bg)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {selectedDoc.currentVersion.extractedText || 'No extracted text available.'}
                </pre>
              </>
            ) : (
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Select a document to inspect extracted text and policy candidates.
              </p>
            )}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
