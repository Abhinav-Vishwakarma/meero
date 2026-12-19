'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import React, { useState } from 'react';
import { EmptyState, ErrorState, LoadingState, PageHeader, StatusBadge } from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface AgentRow {
  id: string;
  name: string;
  allowedTools: string[];
  status: string;
}

export default function AgentsPage(): React.ReactElement {
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [secretOnce, setSecretOnce] = useState<string | null>(null);

  const query = useQuery({
    queryKey: queryKeys.developer.agents(),
    queryFn: () => apiFetch<{ items: AgentRow[] }>('/api/v1/agents'),
  });

  const createMut = useMutation({
    mutationFn: () =>
      apiFetch<{ clientKeyShownOnce: string }>('/api/v1/agents', {
        method: 'POST',
        body: { name, allowedTools: ['policy.read', 'evidence.read', 'decision.evaluate'] },
      }),
    onSuccess: (res) => {
      setName('');
      setSecretOnce(res.clientKeyShownOnce);
      void qc.invalidateQueries({ queryKey: queryKeys.developer.agents() });
    },
  });

  const toggleMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'active' | 'disabled' | 'revoked' }) =>
      apiFetch(`/api/v1/agents/${id}`, { method: 'PATCH', body: { status } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.developer.agents() }),
  });

  return (
    <DashboardShell title="AI Agents">
      <PageHeader
        title="AI Agents & Service Accounts"
        description="Machine identities with explicit tool allowlists and instant revocation."
      />

      <div
        className="mb-5 flex flex-wrap gap-2 rounded-[var(--radius-lg)] border p-4"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Agent name (e.g., Refund Triage Agent)"
          className="flex-1 min-w-[200px] rounded-[var(--radius-md)] border px-3 py-1.5 text-xs"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
        />
        <button
          type="button"
          disabled={!name.trim()}
          onClick={() => createMut.mutate()}
          className="inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <Plus className="h-3.5 w-3.5" /> Register Agent
        </button>
        {secretOnce && (
          <p className="w-full font-mono text-[11px] break-all" style={{ color: 'var(--status-approved)' }}>
            Client key (shown once): {secretOnce}
          </p>
        )}
      </div>

      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message="Failed to load agents." />
      ) : (query.data?.items ?? []).length === 0 ? (
        <EmptyState title="No registered agents" description="Register an AI agent service account above." />
      ) : (
        <div className="space-y-2">
          {(query.data?.items ?? []).map((ag) => (
            <div
              key={ag.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-lg)] border p-4"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{ag.name}</span>
                  <StatusBadge status={ag.status} />
                </div>
                <p className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Tools: {ag.allowedTools.join(', ')}
                </p>
              </div>
              <div className="flex gap-2">
                {ag.status === 'active' ? (
                  <button
                    type="button"
                    onClick={() => toggleMut.mutate({ id: ag.id, status: 'disabled' })}
                    className="rounded-full border px-3 py-1 text-xs"
                    style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                  >
                    Disable
                  </button>
                ) : ag.status === 'disabled' ? (
                  <button
                    type="button"
                    onClick={() => toggleMut.mutate({ id: ag.id, status: 'active' })}
                    className="rounded-full border px-3 py-1 text-xs"
                    style={{ borderColor: 'var(--status-approved)', color: 'var(--status-approved)' }}
                  >
                    Activate
                  </button>
                ) : null}
                {ag.status !== 'revoked' && (
                  <button
                    type="button"
                    onClick={() => toggleMut.mutate({ id: ag.id, status: 'revoked' })}
                    className="rounded-full border px-3 py-1 text-xs"
                    style={{ borderColor: 'var(--status-rejected)', color: 'var(--status-rejected)' }}
                  >
                    Revoke
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
