'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import React from 'react';
import { DataTable, ErrorState, LoadingState, PageHeader, StatusBadge } from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiDownload, apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface AuditRow {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string;
  outcome: string;
  correlationId: string;
  createdAt: string;
}

const columns: ColumnDef<AuditRow, unknown>[] = [
  {
    accessorKey: 'createdAt',
    header: 'Timestamp',
    cell: ({ row }) => (
      <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
        {new Date(row.original.createdAt).toLocaleString()}
      </span>
    ),
  },
  {
    accessorKey: 'action',
    header: 'Action',
    cell: ({ row }) => (
      <span className="font-mono text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
        {row.original.action}
      </span>
    ),
  },
  {
    accessorKey: 'resourceType',
    header: 'Resource',
    cell: ({ row }) => <span className="text-xs">{row.original.resourceType}</span>,
  },
  {
    accessorKey: 'outcome',
    header: 'Outcome',
    cell: ({ row }) => <StatusBadge status={row.original.outcome} />,
  },
  {
    accessorKey: 'correlationId',
    header: 'Correlation ID',
    cell: ({ row }) => (
      <span className="font-mono text-[11px]" style={{ color: 'var(--text-muted)' }}>
        {row.original.correlationId}
      </span>
    ),
  },
];

export default function AuditPage(): React.ReactElement {
  const query = useQuery({
    queryKey: queryKeys.audit.all(),
    queryFn: () => apiFetch<{ items: AuditRow[] }>('/api/v1/audit'),
  });

  return (
    <DashboardShell title="Audit Logs">
      <PageHeader
        title="Immutable Audit Trail"
        description="Searchable, append-only record of organization governance, policy, evidence, and decision events."
        actions={
          <button
            type="button"
            onClick={() => void apiDownload('/api/v1/audit?format=csv', 'meero-audit-export.csv')}
            className="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold"
            style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        }
      />
      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message="Failed to load audit log." onRetry={() => void query.refetch()} />
      ) : (
        <DataTable data={query.data?.items ?? []} columns={columns} searchPlaceholder="Search audit events…" />
      )}
    </DashboardShell>
  );
}
