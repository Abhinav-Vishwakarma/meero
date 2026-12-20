'use client';

import { useQuery } from '@tanstack/react-query';
import { Activity, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import React from 'react';
import { ChatShell } from '@/components/chat-shell';
import { apiFetch } from '@/lib/api-client';

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
}

export default function ActivityPage(): React.ReactElement {
  const query = useQuery({
    queryKey: ['audit', 'recent'],
    queryFn: () => apiFetch<{ items: AuditRow[] }>('/api/v1/audit?limit=40'),
  });

  const items = query.data?.items ?? [];

  return (
    <ChatShell>
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 overflow-y-auto px-6 py-10">
        <div className="flex items-center justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-medium opacity-70" style={{ color: 'var(--text-primary)' }}>
              <Activity className="h-3.5 w-3.5" aria-hidden="true" /> Activity
            </p>
            <h1 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Recent Decisions &amp; Events
            </h1>
          </div>
          <Link
            href="/audit"
            className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium"
            style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          >
            Full Audit Log <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="space-y-2">
          {items.length === 0 ? (
            <div
              className="rounded-2xl border p-8 text-center text-xs opacity-70"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              {query.isLoading ? 'Loading recent activity…' : 'No activity recorded yet. Start a chat to submit your first request.'}
            </div>
          ) : (
            items.map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-xs backdrop-blur-md"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'color-mix(in srgb, var(--surface) 55%, transparent)',
                  color: 'var(--text-primary)',
                }}
              >
                <div className="min-w-0">
                  <p className="font-medium truncate">{row.action}</p>
                  <p className="opacity-65 font-mono text-[10px]">
                    {row.entityType}{row.entityId ? ` · ${row.entityId}` : ''}
                  </p>
                </div>
                <span className="shrink-0 opacity-60 text-[10px]">
                  {new Date(row.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </ChatShell>
  );
}
