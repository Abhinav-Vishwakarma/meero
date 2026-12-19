'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import React from 'react';
import { DataTable, ErrorState, LoadingState, PageHeader, StatusBadge } from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface DecisionRow {
  id: string;
  outcome: string;
  riskLevel: string;
  reasonSummary: string;
  createdAt: string;
}

const columns: ColumnDef<DecisionRow, unknown>[] = [
  {
    accessorKey: 'outcome',
    header: 'Outcome',
    cell: ({ row }) => <StatusBadge status={row.original.outcome} />,
  },
  {
    accessorKey: 'riskLevel',
    header: 'Risk',
    cell: ({ row }) => <span className="font-mono text-xs uppercase">{row.original.riskLevel}</span>,
  },
  {
    accessorKey: 'reasonSummary',
    header: 'Explanation',
    cell: ({ row }) => (
      <span className="text-xs line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
        {row.original.reasonSummary}
      </span>
    ),
  },
  {
    id: 'inspect',
    header: 'Detail',
    cell: ({ row }) => (
      <Link
        href={`/decisions/${row.original.id}`}
        className="text-xs font-medium underline"
        style={{ color: 'var(--accent-primary)' }}
      >
        Inspect
      </Link>
    ),
  },
];

export default function DecisionsPage(): React.ReactElement {
  const query = useQuery({
    queryKey: queryKeys.decisions.all(),
    queryFn: () => apiFetch<{ items: DecisionRow[] }>('/api/v1/decisions'),
  });

  return (
    <DashboardShell title="Decisions">
      <PageHeader
        title="Decision Inbox"
        description="Immutable audit-backed evaluations across active policies and verified evidence."
      />
      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message="Failed to load decisions." onRetry={() => void query.refetch()} />
      ) : (
        <DataTable data={query.data?.items ?? []} columns={columns} searchPlaceholder="Filter decisions…" />
      )}
    </DashboardShell>
  );
}
