'use client';

import {
  generateAiCsvPrompt,
  generateCsvTemplate,
  RECORD_SCHEMAS,
  type RecordType,
} from '@meero/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Download, UploadCloud, X } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { apiFetch } from '@/lib/api-client';

interface ImportPreviewResult {
  totalRows: number;
  summary: { newCount: number; updateCount: number; skipCount: number; invalidCount: number };
  errors: Array<{ rowNumber: number; externalId: string; field: string; message: string }>;
}

export function CsvImportChatCard({ onClose }: { onClose: () => void }): React.ReactElement {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [recordType, setRecordType] = useState<RecordType>('customers');
  const [companyName, setCompanyName] = useState('Nexora Technologies Pvt. Ltd.');
  const [rowCount, setRowCount] = useState('25');
  const [mode, setMode] = useState<'fictional' | 'format_existing'>('fictional');
  const [copied, setCopied] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [filename, setFilename] = useState('import.csv');
  const [preview, setPreview] = useState<ImportPreviewResult | null>(null);
  const [committed, setCommitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generated directly from schema registry — ZERO AI API calls!
  const generatedPrompt = generateAiCsvPrompt(recordType, {
    companyName: companyName.trim() || 'Your Company',
    rowCount: Math.max(1, Math.min(200, Number.parseInt(rowCount || '10', 10))),
    mode,
  });

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Clipboard copy failed. Select and copy manually.');
    }
  };

  const handleDownloadTemplate = () => {
    const csv = generateCsvTemplate(recordType);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${recordType}-template.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const previewMut = useMutation({
    mutationFn: (payload: { text: string; name: string }) =>
      apiFetch<ImportPreviewResult>(`/api/v1/records/${recordType}/import/preview`, {
        method: 'POST',
        body: { csvText: payload.text, filename: payload.name, mode: 'insert_only' },
      }),
    onSuccess: (res) => {
      setPreview(res);
      setCommitted(false);
      setError(null);
    },
    onError: (e: unknown) => setError(e instanceof Error ? e.message : 'Validation failed.'),
  });

  const commitMut = useMutation({
    mutationFn: () =>
      apiFetch(`/api/v1/records/${recordType}/import/commit`, {
        method: 'POST',
        body: { csvText, filename, mode: 'insert_only' },
      }),
    onSuccess: () => {
      setCommitted(true);
      setError(null);
      void qc.invalidateQueries({ queryKey: ['records', recordType] });
    },
    onError: (e: unknown) => setError(e instanceof Error ? e.message : 'Commit failed.'),
  });

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setFilename(file.name);
    previewMut.mutate({ text, name: file.name });
  };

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
          <h3 className="text-sm font-semibold">Import Company Data (/import)</h3>
          <p className="text-[11px] opacity-65">
            Schema-driven AI prompt &amp; validated CSV import · 0 AI calls · Imported rows default to pending
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close import card" className="h-7 w-7 inline-flex items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-3 text-[11px]">
        <label className="space-y-1">
          <span className="opacity-75">Record Type</span>
          <select
            value={recordType}
            onChange={(e) => {
              setRecordType(e.target.value as RecordType);
              setPreview(null);
            }}
            className="w-full rounded-xl border px-3 py-2 text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          >
            {Object.values(RECORD_SCHEMAS).map((s) => (
              <option key={s.type} value={s.type}>{s.label}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="opacity-75">Company Name</span>
          <input
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="w-full rounded-xl border px-3 py-2 text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          />
        </label>
        <label className="space-y-1">
          <span className="opacity-75">Row Count</span>
          <input
            type="number"
            min="1"
            max="200"
            value={rowCount}
            onChange={(e) => setRowCount(e.target.value)}
            className="w-full rounded-xl border px-3 py-2 text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        <button
          type="button"
          onClick={() => setMode('fictional')}
          className="rounded-full border px-3 py-1 font-medium"
          style={{
            borderColor: mode === 'fictional' ? 'var(--accent-primary)' : 'var(--border)',
            color: mode === 'fictional' ? 'var(--accent-primary)' : 'var(--text-secondary)',
          }}
        >
          Fictional Data Mode
        </button>
        <button
          type="button"
          onClick={() => setMode('format_existing')}
          className="rounded-full border px-3 py-1 font-medium"
          style={{
            borderColor: mode === 'format_existing' ? 'var(--accent-primary)' : 'var(--border)',
            color: mode === 'format_existing' ? 'var(--accent-primary)' : 'var(--text-secondary)',
          }}
        >
          Format Existing Data Mode
        </button>
        <button
          type="button"
          onClick={() => void handleCopyPrompt()}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium"
          style={{ borderColor: 'var(--border)' }}
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Prompt Copied' : 'Copy AI Prompt'}
        </button>
        <button
          type="button"
          onClick={handleDownloadTemplate}
          className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium"
          style={{ borderColor: 'var(--border)' }}
        >
          <Download className="h-3 w-3" /> Template CSV
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => void handleFile(e.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold text-white"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <UploadCloud className="h-3 w-3" /> Upload CSV
        </button>
      </div>

      {preview && !committed && (
        <div className="rounded-xl border p-3 space-y-2 text-xs" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)' }}>
          <p className="font-semibold">
            Validation Preview ({preview.totalRows} rows):{' '}
            <span style={{ color: 'var(--status-approve)' }}>{preview.summary.newCount} new</span> ·{' '}
            <span>{preview.summary.updateCount} update</span> ·{' '}
            <span style={{ color: 'var(--status-reject)' }}>{preview.summary.invalidCount} invalid</span>
          </p>
          {preview.errors.length > 0 && (
            <ul className="max-h-24 overflow-y-auto space-y-0.5 text-[11px]" style={{ color: 'var(--status-reject)' }}>
              {preview.errors.slice(0, 6).map((err, i) => (
                <li key={i}>Row {err.rowNumber} ({err.field}): {err.message}</li>
              ))}
            </ul>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => commitMut.mutate()}
              disabled={commitMut.isPending || preview.summary.newCount + preview.summary.updateCount === 0}
              className="rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Confirm Import (Pending Review)
            </button>
          </div>
        </div>
      )}

      {committed && (
        <p className="text-xs font-medium" style={{ color: 'var(--status-approve)' }}>
          ✓ Imported {filename} as pending records. Review &amp; verify them in Company Records.
        </p>
      )}
      {error && (
        <p className="text-[11px]" style={{ color: 'var(--status-reject)' }}>{error}</p>
      )}
    </div>
  );
}
