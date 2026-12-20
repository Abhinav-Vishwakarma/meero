'use client';

import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table';
import { AlertCircle, ArrowLeft, ArrowUpDown, Loader2, Search, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import Link from 'next/link';
import React, { useState } from 'react';

/** Consistently formatted pill Back button used across detail and sub-pages. */
export function BackButton({
  href,
  label = 'Back',
}: {
  href: string;
  label?: string;
}): React.ReactElement {
  return (
    <Link
      href={href}
      className="meero-focus-ring group mb-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-md transition-colors hover:bg-[var(--surface-hover)]"
      style={{
        borderColor: 'var(--border)',
        backgroundColor: 'var(--surface)',
        color: 'var(--text-primary)',
      }}
    >
      <ArrowLeft
        className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5"
        aria-hidden="true"
      />
      <span>{label}</span>
    </Link>
  );
}

/** Accessible inline confirm-delete button preventing accidental deletion and showing live deleting state. */
export function DeleteButton({
  onConfirm,
  pending = false,
  label = 'Delete',
  ariaLabel = 'Delete item',
}: {
  onConfirm: () => void;
  pending?: boolean;
  label?: string;
  ariaLabel?: string;
}): React.ReactElement {
  const [confirming, setConfirming] = useState(false);

  if (pending) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium"
        style={{
          borderColor: 'var(--status-reject)',
          backgroundColor: 'var(--status-reject-bg)',
          color: 'var(--status-reject)',
        }}
        role="status"
      >
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        <span>Deleting…</span>
      </span>
    );
  }

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-1">
        <button
          type="button"
          onClick={() => {
            setConfirming(false);
            onConfirm();
          }}
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white transition-opacity"
          style={{ backgroundColor: 'var(--status-reject)' }}
        >
          Confirm
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded-full border px-2 py-1 text-[11px] font-medium"
          style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
        >
          Cancel
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      aria-label={ariaLabel}
      className="meero-focus-ring inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors hover:bg-[var(--status-reject-bg)]"
      style={{ borderColor: 'var(--border)', color: 'var(--status-reject)' }}
    >
      <Trash2 className="h-3 w-3" aria-hidden="true" />
      {label ? <span>{label}</span> : null}
    </button>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  backHref,
  backLabel,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
}): React.ReactElement {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="mb-6"
    >
      {backHref && <BackButton href={backHref} label={backLabel ?? 'Back'} />}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {title}
          </h2>
          {description && (
            <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </motion.div>
  );
}

const BADGE_STYLES: Readonly<Record<string, { bg: string; color: string }>> = {
  approve: { bg: 'var(--status-approved-bg)', color: 'var(--status-approved)' },
  approved: { bg: 'var(--status-approved-bg)', color: 'var(--status-approved)' },
  active: { bg: 'var(--status-approved-bg)', color: 'var(--status-approved)' },
  verified: { bg: 'var(--status-approved-bg)', color: 'var(--status-approved)' },
  completed: { bg: 'var(--status-approved-bg)', color: 'var(--status-approved)' },
  reject: { bg: 'var(--status-rejected-bg)', color: 'var(--status-rejected)' },
  rejected: { bg: 'var(--status-rejected-bg)', color: 'var(--status-rejected)' },
  failed: { bg: 'var(--status-rejected-bg)', color: 'var(--status-rejected)' },
  revoked: { bg: 'var(--status-rejected-bg)', color: 'var(--status-rejected)' },
  request_info: { bg: 'var(--status-warning-bg)', color: 'var(--status-warning)' },
  pending: { bg: 'var(--status-warning-bg)', color: 'var(--status-warning)' },
  pending_review: { bg: 'var(--status-warning-bg)', color: 'var(--status-warning)' },
  draft: { bg: 'var(--surface-elevated)', color: 'var(--text-secondary)' },
  escalate: { bg: 'var(--status-escalated-bg)', color: 'var(--status-escalated)' },
  escalated: { bg: 'var(--status-escalated-bg)', color: 'var(--status-escalated)' },
};

export function StatusBadge({ status }: { status: string }): React.ReactElement {
  const key = status.toLowerCase();
  const style = BADGE_STYLES[key] ?? {
    bg: 'var(--surface-elevated)',
    color: 'var(--text-secondary)',
  };
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wide"
      style={{ backgroundColor: style.bg, color: style.color }}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}

export function formatMoney(amountMinor: number, currencyCode = 'USD'): string {
  const locale = currencyCode.toUpperCase() === 'INR' ? 'en-IN' : 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode,
  }).format(amountMinor / 100);
}

export function LoadingState({ label = 'Loading data…' }: { label?: string }): React.ReactElement {
  return (
    <div
      className="flex items-center justify-center gap-2 rounded-[var(--radius-lg)] border p-10 text-sm"
      style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-secondary)' }}
    >
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}): React.ReactElement {
  return (
    <div
      className="flex flex-col items-center justify-center gap-3 rounded-[var(--radius-lg)] border p-8 text-center"
      style={{
        borderColor: 'var(--status-rejected)',
        backgroundColor: 'var(--status-rejected-bg)',
      }}
    >
      <AlertCircle className="h-5 w-5" style={{ color: 'var(--status-rejected)' }} aria-hidden="true" />
      <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
        {message}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}): React.ReactElement {
  return (
    <div
      className="rounded-[var(--radius-lg)] border border-dashed p-10 text-center space-y-2"
      style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
    >
      <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
        {title}
      </p>
      <p className="mx-auto max-w-md text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
        {description}
      </p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}): React.ReactElement {
  return (
    <div
      className="rounded-[var(--radius-lg)] border p-4"
      style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
    >
      <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
        {label}
      </p>
      <p className="mt-1.5 text-2xl font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
        {value}
      </p>
      {hint && (
        <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
          {hint}
        </p>
      )}
    </div>
  );
}

export function DataTable<TData>({
  data,
  columns,
  searchPlaceholder = 'Filter records…',
  emptyTitle = 'No records yet',
  emptyDescription = 'Records will appear here once created.',
}: {
  data: TData[];
  columns: ColumnDef<TData, unknown>[];
  searchPlaceholder?: string;
  emptyTitle?: string;
  emptyDescription?: string;
}): React.ReactElement {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');

  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  if (data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="space-y-3">
      <div className="relative max-w-xs">
        <Search
          className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5"
          style={{ color: 'var(--text-muted)' }}
          aria-hidden="true"
        />
        <input
          type="text"
          value={globalFilter}
          onChange={(e) => setGlobalFilter(e.target.value)}
          placeholder={searchPlaceholder}
          className="meero-focus-ring w-full rounded-[var(--radius-md)] border py-1.5 pl-8 pr-3 text-xs"
          style={{
            borderColor: 'var(--border)',
            backgroundColor: 'var(--surface)',
            color: 'var(--text-primary)',
          }}
        />
      </div>

      <div
        className="overflow-x-auto rounded-[var(--radius-lg)] border"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <table className="w-full text-left text-sm">
          <thead
            className="border-b text-[11px] uppercase tracking-wider"
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
          >
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => (
                  <th key={header.id} className="px-4 py-3 font-semibold">
                    {header.isPlaceholder ? null : header.column.getCanSort() ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex items-center gap-1 hover:opacity-80"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ) : (
                      flexRender(header.column.columnDef.header, header.getContext())
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className="hover:bg-[var(--surface-hover)] transition-colors">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3 align-middle">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
