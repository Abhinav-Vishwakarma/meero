'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MessageSquare, Pin, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import React from 'react';
import { EmptyState, ErrorState, LoadingState, PageHeader } from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface ConversationRow {
  id: string;
  title: string;
  pinned: boolean;
  status: string;
  updatedAt: string;
}

export default function ConversationsPage(): React.ReactElement {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.conversations.all(),
    queryFn: () => apiFetch<{ items: ConversationRow[] }>('/api/v1/conversations'),
  });

  const pinMutation = useMutation({
    mutationFn: ({ id, pinned }: { id: string; pinned: boolean }) =>
      apiFetch(`/api/v1/conversations/${id}`, { method: 'PATCH', body: { pinned } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.conversations.all() }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/conversations/${id}`, { method: 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.conversations.all() }),
  });

  const items = query.data?.items ?? [];

  return (
    <DashboardShell title="Conversations">
      <PageHeader
        title="Conversation History"
        description="Persistent employee assistant threads linked to evaluated requests and decisions."
        actions={
          <Link
            href="/assistant"
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Conversation
          </Link>
        }
      />

      {query.isLoading ? (
        <LoadingState label="Loading conversations…" />
      ) : query.isError ? (
        <ErrorState message="Could not load conversations." onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No conversations yet"
          description="Start a new request in the Employee Assistant to create a persisted evaluation thread."
        />
      ) : (
        <div className="space-y-2">
          {items.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border p-4"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
            >
              <Link
                href={`/assistant?conversationId=${c.id}`}
                className="flex min-w-0 flex-1 items-center gap-3"
              >
                <MessageSquare
                  className="h-4 w-4 shrink-0"
                  style={{ color: 'var(--accent-primary)' }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    {c.title}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Updated {new Date(c.updatedAt).toLocaleString()}
                  </p>
                </div>
              </Link>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => pinMutation.mutate({ id: c.id, pinned: !c.pinned })}
                  aria-label={c.pinned ? 'Unpin conversation' : 'Pin conversation'}
                  className="rounded-[var(--radius-md)] border p-1.5 hover:bg-[var(--surface-hover)]"
                  style={{
                    borderColor: 'var(--border)',
                    color: c.pinned ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  }}
                >
                  <Pin className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => deleteMutation.mutate(c.id)}
                  aria-label="Delete conversation"
                  className="rounded-[var(--radius-md)] border p-1.5 hover:bg-[var(--surface-hover)]"
                  style={{ borderColor: 'var(--border)', color: 'var(--status-rejected)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
