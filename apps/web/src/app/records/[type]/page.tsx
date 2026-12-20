'use client';

import {
  RECORD_SCHEMAS,
  type RecordSchemaDef,
  type RecordType,
} from '@meero/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Archive,
  CheckCircle2,
  Copy,
  Download,
  Plus,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { useParams } from 'next/navigation';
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
import { apiDownload, apiFetch } from '@/lib/api-client';

interface RecordRow {
  id: string;
  externalId: string;
  version: number;
  verificationStatus: string;
  source: string;
  dataJson: Record<string, unknown>;
}

interface ImportPreview {
  totalRows: number;
  missingColumns: string[];
  unexpectedColumns: string[];
  summary: { newCount: number; updateCount: number; skipCount: number; invalidCount: number };
  errors: Array<{ rowNumber: number; externalId: string; field: string; message: string }>;
}

export default function RecordModulePage(): React.ReactElement {
  const { type } = useParams<{ type: string }>();
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);

  const schema: RecordSchemaDef | undefined =
    type && type in RECORD_SCHEMAS ? RECORD_SCHEMAS[type as RecordType] : undefined;

  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [showAiPrompt, setShowAiPrompt] = useState(false);
  const [companyName, setCompanyName] = useState('Nexora Technologies Pvt. Ltd.');
  const [rowCount, setRowCount] = useState('25');
  const [aiPrompt, setAiPrompt] = useState('');
  const [copied, setCopied] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvFilename, setCsvFilename] = useState('import.csv');
  const [importMode, setImportMode] = useState<'insert_only' | 'upsert'>('insert_only');
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const queryKey = ['records', type, search] as const;
  const query = useQuery({
    queryKey,
    queryFn: () =>
      apiFetch<{ items: RecordRow[] }>(
        `/api/v1/records/${type}${search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ''}`,
      ),
    enabled: Boolean(schema),
  });

  const createMut = useMutation({
    mutationFn: () =>
      apiFetch(`/api/v1/records/${type}`, { method: 'POST', body: formValues }),
    onSuccess: () => {
      setShowCreate(false);
      setFormValues({});
      setError(null);
      void qc.invalidateQueries({ queryKey: ['records', type] });
    },
    onError: (e: unknown) => setError(e instanceof Error ? e.message : 'Create failed.'),
  });

  const verifyMut = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/records/${type}/${id}/verify`, { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['records', type] }),
  });

  const archiveMut = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/records/${type}/${id}/archive`, { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['records', type] }),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/records/${type}/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setError(null);
      void qc.invalidateQueries({ queryKey: ['records', type] });
    },
    onError: (e: unknown) => setError(e instanceof Error ? e.message : 'Delete failed.'),
  });

  const promptMut = useMutation({
    mutationFn: () =>
      apiFetch<{ prompt: string }>(`/api/v1/records/${type}/ai-prompt`, {
        method: 'POST',
        body: {
          companyName: companyName.trim() || 'Nexora Technologies Pvt. Ltd.',
          rowCount: Math.max(1, Math.min(200, Number.parseInt(rowCount || '10', 10))),
          mode: 'fictional',
        },
      }),
    onSuccess: (res) => {
      setAiPrompt(res.prompt);
      setCopied(false);
    },
  });

  const previewMut = useMutation({
    mutationFn: (payload: { text: string; name: string }) =>
      apiFetch<ImportPreview>(`/api/v1/records/${type}/import/preview`, {
        method: 'POST',
        body: { csvText: payload.text, filename: payload.name, mode: importMode },
      }),
    onSuccess: (res) => {
      setPreview(res);
      setError(null);
    },
    onError: (e: unknown) => setError(e instanceof Error ? e.message : 'CSV preview failed.'),
  });

  const commitMut = useMutation({
    mutationFn: () =>
      apiFetch(`/api/v1/records/${type}/import/commit`, {
        method: 'POST',
        body: { csvText, filename: csvFilename, mode: importMode },
      }),
    onSuccess: () => {
      setPreview(null);
      setCsvText('');
      void qc.invalidateQueries({ queryKey: ['records', type] });
    },
    onError: (e: unknown) => setError(e instanceof Error ? e.message : 'CSV import failed.'),
  });

  if (!schema) {
    return (
      <DashboardShell title="Record Not Found">
        <ErrorState message={`Unknown record module: ${type}`} />
      </DashboardShell>
    );
  }

  const items = query.data?.items ?? [];

  const handleFilePick = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setCsvFilename(file.name);
    previewMut.mutate({ text, name: file.name });
  };

  return (
    <DashboardShell title={`Records · ${schema.pluralLabel}`}>
      <PageHeader
        title={schema.pluralLabel}
        backHref="/records"
        backLabel="Back to Company Records"
        description={schema.description}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void apiDownload(`/api/v1/records/${type}/template`, `${type}-template.csv`)}
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              <Download className="h-3.5 w-3.5" /> Template
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAiPrompt((v) => !v);
                if (!aiPrompt) promptMut.mutate();
              }}
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium"
              style={{ borderColor: 'var(--accent-primary)', color: 'var(--accent-primary)' }}
            >
              <Sparkles className="h-3.5 w-3.5" /> Generate CSV with AI
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                void handleFilePick(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              <UploadCloud className="h-3.5 w-3.5" /> Import CSV
            </button>
            <button
              type="button"
              onClick={() => void apiDownload(`/api/v1/records/${type}/export`, `${type}-export.csv`)}
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium"
              style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            >
              <Download className="h-3.5 w-3.5" /> Export
            </button>
            <button
              type="button"
              onClick={() => setShowCreate((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Plus className="h-3.5 w-3.5" /> Add {schema.label}
            </button>
          </div>
        }
      />

      {error && (
        <p className="mb-4 text-xs font-medium" style={{ color: 'var(--status-rejected)' }}>
          {error}
        </p>
      )}

      {/* Generate CSV with AI Prompt Panel */}
      {showAiPrompt && (
        <div
          className="mb-5 rounded-[var(--radius-xl)] border p-4 space-y-3"
          style={{ borderColor: 'var(--accent-primary)', backgroundColor: 'var(--surface)' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Company name"
              className="rounded-[var(--radius-md)] border px-3 py-1.5 text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
            />
            <input
              type="number"
              min="1"
              max="200"
              value={rowCount}
              onChange={(e) => setRowCount(e.target.value)}
              className="w-24 rounded-[var(--radius-md)] border px-3 py-1.5 text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
            />
            <button
              type="button"
              onClick={() => promptMut.mutate()}
              className="rounded-full px-3 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Refresh Prompt
            </button>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(aiPrompt);
                setCopied(true);
              }}
              className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              <Copy className="h-3.5 w-3.5" /> {copied ? 'Copied!' : 'Copy Prompt'}
            </button>
          </div>
          <pre
            className="max-h-60 overflow-y-auto whitespace-pre-wrap rounded-[var(--radius-md)] border p-3 font-mono text-[11px]"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg)', color: 'var(--text-secondary)' }}
          >
            {aiPrompt || 'Generating schema-driven prompt…'}
          </pre>
        </div>
      )}

      {/* CSV Import Preview Panel */}
      {preview && (
        <div
          className="mb-5 rounded-[var(--radius-xl)] border p-4 space-y-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Import Preview: {csvFilename} ({preview.totalRows} rows)
            </h3>
            <select
              value={importMode}
              onChange={(e) => setImportMode(e.target.value as 'insert_only' | 'upsert')}
              className="rounded-[var(--radius-md)] border px-2.5 py-1 text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
            >
              <option value="insert_only">Insert only (skip duplicates)</option>
              <option value="upsert">Upsert (update existing)</option>
            </select>
          </div>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            New: <strong>{preview.summary.newCount}</strong> · Update:{' '}
            <strong>{preview.summary.updateCount}</strong> · Skip:{' '}
            <strong>{preview.summary.skipCount}</strong> · Invalid:{' '}
            <strong style={{ color: preview.summary.invalidCount > 0 ? 'var(--status-rejected)' : undefined }}>
              {preview.summary.invalidCount}
            </strong>
          </p>
          {preview.errors.length > 0 && (
            <div className="max-h-36 overflow-y-auto rounded-[var(--radius-md)] border p-2 text-[11px] font-mono space-y-1" style={{ borderColor: 'var(--status-rejected)', backgroundColor: 'var(--status-rejected-bg)' }}>
              {preview.errors.slice(0, 15).map((err, i) => (
                <p key={i}>Row {err.rowNumber} [{err.field}]: {err.message}</p>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => commitMut.mutate()}
              disabled={commitMut.isPending}
              className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--status-approved)' }}
            >
              Commit Valid Rows (as Pending)
            </button>
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="rounded-full border px-4 py-1.5 text-xs"
              style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Manual Create Form */}
      {showCreate && (
        <div
          className="mb-5 rounded-[var(--radius-xl)] border p-4 space-y-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            New {schema.label}
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {schema.fields.map((field) => (
              <div key={field.name}>
                <label className="block text-[11px] font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                  {field.label} {field.required ? '*' : ''}
                </label>
                {field.enumValues ? (
                  <select
                    value={formValues[field.name] ?? ''}
                    onChange={(e) => setFormValues((p) => ({ ...p, [field.name]: e.target.value }))}
                    className="w-full rounded-[var(--radius-md)] border px-2.5 py-1.5 text-xs"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
                  >
                    <option value="">Select…</option>
                    {field.enumValues.map((v) => (
                      <option key={v} value={v}>{v}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={formValues[field.name] ?? ''}
                    placeholder={field.example}
                    onChange={(e) => setFormValues((p) => ({ ...p, [field.name]: e.target.value }))}
                    className="w-full rounded-[var(--radius-md)] border px-2.5 py-1.5 text-xs"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
                  />
                )}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => createMut.mutate()}
            className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            Save {schema.label}
          </button>
        </div>
      )}

      <div className="mb-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Search ${schema.pluralLabel.toLowerCase()}…`}
          className="w-full max-w-xs rounded-[var(--radius-md)] border px-3 py-1.5 text-xs"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }}
        />
      </div>

      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message="Failed to load records." onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title={`No ${schema.pluralLabel.toLowerCase()} yet`}
          description="Add records manually, download the CSV template, or click Generate CSV with AI to create valid test data."
        />
      ) : (
        <div
          className="overflow-x-auto rounded-[var(--radius-lg)] border"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <table className="w-full text-left text-xs">
            <thead className="border-b uppercase text-[10px]" style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}>
              <tr>
                {schema.fields.slice(0, 5).map((f) => (
                  <th key={f.name} className="px-3 py-2.5 font-semibold">{f.label}</th>
                ))}
                <th className="px-3 py-2.5 font-semibold">Verification</th>
                <th className="px-3 py-2.5 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {items.map((r) => (
                <tr key={r.id} className="hover:bg-[var(--surface-hover)]">
                  {schema.fields.slice(0, 5).map((f) => (
                    <td key={f.name} className="px-3 py-2.5 font-mono" style={{ color: 'var(--text-primary)' }}>
                      {String(r.dataJson[f.name] ?? '')}
                    </td>
                  ))}
                  <td className="px-3 py-2.5">
                    <StatusBadge status={r.verificationStatus} />
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex gap-1.5">
                      {r.verificationStatus !== 'verified' && (
                        <button
                          type="button"
                          onClick={() => verifyMut.mutate(r.id)}
                          aria-label="Verify record"
                          className="rounded border p-1"
                          style={{ borderColor: 'var(--status-approved)', color: 'var(--status-approved)' }}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => archiveMut.mutate(r.id)}
                        aria-label="Archive record"
                        className="rounded border p-1"
                        style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                      <DeleteButton
                        label=""
                        ariaLabel={`Delete record ${r.externalId}`}
                        pending={deleteMut.isPending && deleteMut.variables === r.id}
                        onConfirm={() => deleteMut.mutate(r.id)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
