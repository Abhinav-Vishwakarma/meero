'use client';

import type { RecordType } from '@meero/contracts';
import { useQuery } from '@tanstack/react-query';
import { Check, Search, X } from 'lucide-react';
import React, { useState } from 'react';
import { apiFetch } from '@/lib/api-client';

export interface SelectableRecord {
  id: string;
  externalId: string;
  verificationStatus: string;
  dataJson: Record<string, unknown>;
}

function formatRecordTitle(rec: SelectableRecord): string {
  const d = rec.dataJson;
  return String(
    d.full_name ??
      d.vendor_name ??
      d.department_name ??
      d.transaction_id ??
      d.invoice_id ??
      d.expense_id ??
      d.exception_id ??
      rec.externalId,
  );
}

function formatRecordMeta(rec: SelectableRecord): string {
  const d = rec.dataJson;
  const parts: string[] = [rec.externalId];
  if (d.email) parts.push(String(d.email));
  if (d.department_id) parts.push(String(d.department_id));
  if (d.designation) parts.push(String(d.designation));
  if (d.amount_minor !== undefined) {
    parts.push(`${String(d.currency_code ?? 'USD')} ${(Number(d.amount_minor) / 100).toFixed(2)}`);
  }
  if (d.purchase_date) parts.push(String(d.purchase_date).slice(0, 10));
  if (d.payment_status) parts.push(String(d.payment_status));
  return parts.join(' · ');
}

interface RecordSelectorProps {
  recordType: RecordType;
  label: string;
  selected: SelectableRecord | null;
  onSelect: (record: SelectableRecord | null) => void;
  /** Optional filter predicate (e.g., only transactions belonging to selected customer). */
  filterFn?: (record: SelectableRecord) => boolean;
}

/**
 * Context-aware searchable record selector powered directly by ordinary backend APIs.
 * ZERO AI API calls. Users never need to memorize database IDs.
 */
export function RecordSelector({
  recordType,
  label,
  selected,
  onSelect,
  filterFn,
}: RecordSelectorProps): React.ReactElement {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const recordsQuery = useQuery({
    queryKey: ['records', 'select', recordType, query],
    queryFn: () =>
      apiFetch<{ items: SelectableRecord[] }>(
        `/api/v1/records/${recordType}${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`,
      ),
    staleTime: 15_000,
  });

  const items = (recordsQuery.data?.items ?? []).filter((r) => (filterFn ? filterFn(r) : true));

  if (selected) {
    return (
      <div className="space-y-1">
        <span className="text-[11px] font-medium opacity-75">{label}</span>
        <div
          className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)' }}
        >
          <div className="min-w-0">
            <p className="font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
              {formatRecordTitle(selected)}
              <span
                className="ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-medium"
                style={{
                  backgroundColor:
                    selected.verificationStatus === 'verified'
                      ? 'var(--status-approve-bg)'
                      : 'var(--status-pending-bg)',
                  color:
                    selected.verificationStatus === 'verified'
                      ? 'var(--status-approve)'
                      : 'var(--status-pending)',
                }}
              >
                {selected.verificationStatus}
              </span>
            </p>
            <p className="truncate font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
              {formatRecordMeta(selected)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelect(null)}
            aria-label={`Change ${label}`}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative space-y-1">
      <span className="text-[11px] font-medium opacity-75">{label}</span>
      <div
        className="flex items-center gap-2 rounded-xl border px-3 py-2"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <Search className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={`Search ${recordType.replace('_', ' ')}…`}
          className="w-full bg-transparent text-xs focus:outline-none"
          style={{ color: 'var(--text-primary)' }}
        />
      </div>

      {open && (
        <div
          className="max-h-48 overflow-y-auto rounded-xl border p-1 shadow-lg"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          {recordsQuery.isLoading ? (
            <p className="px-3 py-2 text-[11px] opacity-60">Searching…</p>
          ) : items.length === 0 ? (
            <p className="px-3 py-2 text-[11px] opacity-60">
              No matching {recordType.replace('_', ' ')} records found. Import or add records in /import.
            </p>
          ) : (
            items.slice(0, 12).map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => {
                  onSelect(rec);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-[var(--surface-hover)]"
              >
                <div className="min-w-0">
                  <p className="font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                    {formatRecordTitle(rec)}
                  </p>
                  <p className="truncate font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                    {formatRecordMeta(rec)}
                  </p>
                </div>
                <Check className="h-3.5 w-3.5 shrink-0 opacity-0" aria-hidden="true" />
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
