'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import React, { useState } from 'react';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatusBadge,
  formatMoney,
} from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface ApprovalRow {
  id: string;
  amountMinor: number;
  currencyCode: string;
  status: string;
  notes: string | null;
  request: { id: string; title: string; description: string } | null;
}

export default function ApprovalsPage(): React.ReactElement {
  const qc = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: queryKeys.approvals.all(),
    queryFn: () => apiFetch<{ items: ApprovalRow[] }>('/api/v1/approvals'),
  });

  const actMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'approve' | 'reject' | 'request_info' | 'escalate' }) =>
      apiFetch(`/api/v1/approvals/${id}/act`, {
        method: 'POST',
        body: { action, notes: notes[id] ?? '' },
      }),
    onSuccess: () => {
      setActionError(null);
      void qc.invalidateQueries({ queryKey: queryKeys.approvals.all() });
      void qc.invalidateQueries({ queryKey: queryKeys.requests.all() });
      void qc.invalidateQueries({ queryKey: queryKeys.analytics.overview() });
    },
    onError: (err: unknown) => {
      setActionError(err instanceof Error ? err.message : 'Approval action failed.');
    },
  });

  const items = query.data?.items ?? [];

  return (
    <DashboardShell title="Approval Inbox">
      <PageHeader
        title="Human Approval Queue"
        description="Separation of duties and minor-unit approval limits are strictly enforced server-side."
      />
      {actionError && (
        <p className="mb-4 text-xs font-medium" style={{ color: 'var(--status-rejected)' }}>
          {actionError}
        </p>
      )}
      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message="Could not load approval queue (requires review permission)." onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No approval tasks"
          description="Escalated requests requiring human review will appear here automatically."
        />
      ) : (
        <div className="space-y-3">
          {items.map((task) => (
            <div
              key={task.id}
              className="rounded-[var(--radius-lg)] border p-4 space-y-3"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {task.request?.title ?? 'Escalated Request'}
                  </h3>
                  <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {task.request?.description}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {formatMoney(task.amountMinor, task.currencyCode)}
                  </span>
                  <StatusBadge status={task.status} />
                </div>
              </div>
              {task.status === 'pending' && (
                <div className="space-y-2">
                  <input
                    value={notes[task.id] ?? ''}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [task.id]: e.target.value }))}
                    placeholder="Reviewer notes…"
                    className="w-full rounded-[var(--radius-md)] border px-3 py-1.5 text-xs"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={actMutation.isPending}
                      onClick={() => actMutation.mutate({ id: task.id, action: 'approve' })}
                      className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold text-white transition-opacity disabled:opacity-50"
                      style={{ backgroundColor: 'var(--status-approved)' }}
                    >
                      {actMutation.isPending && actMutation.variables?.id === task.id && actMutation.variables?.action === 'approve' && (
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      )}
                      {actMutation.isPending && actMutation.variables?.id === task.id && actMutation.variables?.action === 'approve'
                        ? 'Approving…'
                        : 'Approve'}
                    </button>
                    <button
                      type="button"
                      disabled={actMutation.isPending}
                      onClick={() => actMutation.mutate({ id: task.id, action: 'reject' })}
                      className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold text-white transition-opacity disabled:opacity-50"
                      style={{ backgroundColor: 'var(--status-rejected)' }}
                    >
                      {actMutation.isPending && actMutation.variables?.id === task.id && actMutation.variables?.action === 'reject' && (
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      )}
                      {actMutation.isPending && actMutation.variables?.id === task.id && actMutation.variables?.action === 'reject'
                        ? 'Rejecting…'
                        : 'Reject'}
                    </button>
                    <button
                      type="button"
                      disabled={actMutation.isPending}
                      onClick={() => actMutation.mutate({ id: task.id, action: 'request_info' })}
                      className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold transition-opacity disabled:opacity-50"
                      style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                    >
                      {actMutation.isPending && actMutation.variables?.id === task.id && actMutation.variables?.action === 'request_info' && (
                        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      )}
                      {actMutation.isPending && actMutation.variables?.id === task.id && actMutation.variables?.action === 'request_info'
                        ? 'Sending…'
                        : 'Request Info'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
