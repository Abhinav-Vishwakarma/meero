'use client';

import type { ColumnDef } from '@tanstack/react-table';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import React from 'react';
import {
  DataTable,
  ErrorState,
  LoadingState,
  PageHeader,
  StatusBadge,
  formatMoney,
} from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface RequestRow {
  id: string;
  title: string;
  category: string;
  amountMinor: number;
  currencyCode: string;
  status: string;
  createdAt: string;
  currentDecision: { id: string; outcome: string; riskLevel: string } | null;
}

const columns: ColumnDef<RequestRow, unknown>[] = [
  {
    accessorKey: 'title',
    header: 'Request',
    cell: ({ row }) => (
      <Link
        href={`/requests/${row.original.id}`}
        className="font-medium hover:underline"
        style={{ color: 'var(--text-primary)' }}
      >
        {row.original.title}
      </Link>
    ),
  },
  {
    accessorKey: 'category',
    header: 'Category',
    cell: ({ row }) => (
      <span className="capitalize text-xs" style={{ color: 'var(--text-secondary)' }}>
        {row.original.category}
      </span>
    ),
  },
  {
    accessorKey: 'amountMinor',
    header: 'Amount',
    cell: ({ row }) => (
      <span className="font-mono text-xs" style={{ color: 'var(--text-primary)' }}>
        {formatMoney(row.original.amountMinor, row.original.currencyCode)}
      </span>
    ),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    id: 'actions',
    header: 'Action',
    cell: ({ row }) => (
      <Link
        href={`/requests/${row.original.id}`}
        className="text-xs font-medium underline"
        style={{ color: 'var(--accent-primary)' }}
      >
        Inspect
      </Link>
    ),
  },
];

export default function RequestsPage(): React.ReactElement {
  const query = useQuery({
    queryKey: queryKeys.requests.all(),
    queryFn: () => apiFetch<{ items: RequestRow[] }>('/api/v1/requests'),
  });

  return (
    <DashboardShell title="Requests">
      <PageHeader
        title="Requests"
        description="Track submitted requests, decisions, missing information, and approval status."
        actions={
          <Link
            href="/assistant"
            className="rounded-full px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            New Request
          </Link>
        }
      />
      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message="Failed to load requests." onRetry={() => void query.refetch()} />
      ) : (
        <DataTable
          data={query.data?.items ?? []}
          columns={columns}
          searchPlaceholder="Search requests…"
          emptyTitle="No requests submitted yet"
          emptyDescription="Submit your first request in the Employee Assistant."
        />
      )}
    </DashboardShell>
  );
}
