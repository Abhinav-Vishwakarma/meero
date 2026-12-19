'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import React from 'react';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
}

export default function NotificationsPage(): React.ReactElement {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.notifications.all(),
    queryFn: () => apiFetch<{ items: NotificationRow[]; unreadCount: number }>('/api/v1/notifications'),
  });

  const readMut = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/notifications/${id}/read`, { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.notifications.all() }),
  });

  const readAllMut = useMutation({
    mutationFn: () => apiFetch('/api/v1/notifications/read-all', { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.notifications.all() }),
  });

  const items = query.data?.items ?? [];

  return (
    <DashboardShell title="Notifications">
      <PageHeader
        title="Notifications"
        description={`${query.data?.unreadCount ?? 0} unread notification(s)`}
        actions={
          <button
            type="button"
            onClick={() => readAllMut.mutate()}
            className="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold"
            style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          >
            <CheckCheck className="h-3.5 w-3.5" /> Mark all read
          </button>
        }
      />
      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message="Failed to load notifications." />
      ) : items.length === 0 ? (
        <EmptyState title="All caught up" description="Approvals, document results, and escalations appear here." />
      ) : (
        <div className="space-y-2">
          {items.map((n) => (
            <div
              key={n.id}
              onClick={() => !n.readAt && readMut.mutate(n.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && !n.readAt && readMut.mutate(n.id)}
              className="flex items-start gap-3 rounded-[var(--radius-lg)] border p-4 cursor-pointer"
              style={{
                borderColor: n.readAt ? 'var(--border-subtle)' : 'var(--accent-primary)',
                backgroundColor: 'var(--surface)',
                opacity: n.readAt ? 0.75 : 1,
              }}
            >
              <Bell className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{n.title}</p>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{n.message}</p>
                <p className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
