'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Trash2 } from 'lucide-react';
import Link from 'next/link';
import React, { useState } from 'react';
import { ErrorState, LoadingState, PageHeader, StatusBadge } from '@/components/shared-ui';
import { DeveloperShell } from '@/components/shells';
import { API_BASE_URL, apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

export default function DeveloperPage(): React.ReactElement {
  const qc = useQueryClient();
  const [keyName, setKeyName] = useState('');
  const [secretOnce, setSecretOnce] = useState<string | null>(null);
  const [whName, setWhName] = useState('');
  const [whUrl, setWhUrl] = useState('');

  const keysQ = useQuery({
    queryKey: queryKeys.developer.apiKeys(),
    queryFn: () =>
      apiFetch<{ items: Array<{ id: string; name: string; keyPrefix: string; revokedAt: string | null }> }>(
        '/api/v1/api-keys',
      ),
  });
  const whQ = useQuery({
    queryKey: queryKeys.developer.webhooks(),
    queryFn: () =>
      apiFetch<{ items: Array<{ id: string; name: string; targetUrl: string; status: string }> }>(
        '/api/v1/webhooks',
      ),
  });

  const createKeyMut = useMutation({
    mutationFn: () =>
      apiFetch<{ secretShownOnce: string }>('/api/v1/api-keys', {
        method: 'POST',
        body: { name: keyName, scopes: ['policy:read', 'request:create'], expiresInDays: 90 },
      }),
    onSuccess: (res) => {
      setKeyName('');
      setSecretOnce(res.secretShownOnce);
      void qc.invalidateQueries({ queryKey: queryKeys.developer.apiKeys() });
    },
  });

  const revokeKeyMut = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/api-keys/${id}`, { method: 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.developer.apiKeys() }),
  });

  const createWhMut = useMutation({
    mutationFn: () =>
      apiFetch('/api/v1/webhooks', {
        method: 'POST',
        body: { name: whName, targetUrl: whUrl, events: ['decision.completed'] },
      }),
    onSuccess: () => {
      setWhName('');
      setWhUrl('');
      void qc.invalidateQueries({ queryKey: queryKeys.developer.webhooks() });
    },
  });

  return (
    <DeveloperShell>
      <PageHeader
        title="Developer Console"
        description="Scoped API keys (SHA-256 hashed at rest), simulated webhooks, and Swagger OpenAPI reference."
        actions={<div className="flex items-center gap-2"><Link href="/developer/judge" className="rounded-full border px-4 py-1.5 text-xs font-semibold" style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}>Judge Bulk Evaluation</Link><a href={`${API_BASE_URL}/docs`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>Open Swagger UI <ExternalLink className="h-3.5 w-3.5" /></a></div>}
      />

      {keysQ.isLoading ? (
        <LoadingState />
      ) : keysQ.isError ? (
        <ErrorState message="Failed to load developer settings." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div
            className="rounded-[var(--radius-xl)] border p-5 space-y-3"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          >
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Scoped API Keys
            </h3>
            <div className="flex gap-2">
              <input
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                placeholder="Key name"
                className="flex-1 rounded-[var(--radius-md)] border px-3 py-1.5 text-xs"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
              />
              <button
                type="button"
                disabled={!keyName.trim()}
                onClick={() => createKeyMut.mutate()}
                className="rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Create
              </button>
            </div>
            {secretOnce && (
              <p className="font-mono text-[11px] break-all" style={{ color: 'var(--status-approved)' }}>
                Copy now (never shown again): {secretOnce}
              </p>
            )}
            <div className="space-y-2 pt-2">
              {(keysQ.data?.items ?? []).map((k) => (
                <div key={k.id} className="flex items-center justify-between text-xs">
                  <div>
                    <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{k.name}</span>
                    <span className="ml-2 font-mono" style={{ color: 'var(--text-muted)' }}>{k.keyPrefix}…</span>
                  </div>
                  {k.revokedAt ? (
                    <StatusBadge status="revoked" />
                  ) : (
                    <button
                      type="button"
                      onClick={() => revokeKeyMut.mutate(k.id)}
                      aria-label={`Revoke ${k.name}`}
                      style={{ color: 'var(--status-rejected)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div
            className="rounded-[var(--radius-xl)] border p-5 space-y-3"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          >
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Webhooks (Simulation-Only)
            </h3>
            <div className="space-y-2">
              <input
                value={whName}
                onChange={(e) => setWhName(e.target.value)}
                placeholder="Webhook name"
                className="w-full rounded-[var(--radius-md)] border px-3 py-1.5 text-xs"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
              />
              <input
                value={whUrl}
                onChange={(e) => setWhUrl(e.target.value)}
                placeholder="https://example.com/webhooks/meero"
                className="w-full rounded-[var(--radius-md)] border px-3 py-1.5 text-xs"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
              />
              <button
                type="button"
                disabled={!whName.trim() || !whUrl.trim()}
                onClick={() => createWhMut.mutate()}
                className="rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Add Webhook
              </button>
            </div>
            <div className="space-y-2 pt-2">
              {(whQ.data?.items ?? []).map((wh) => (
                <div key={wh.id} className="flex items-center justify-between text-xs">
                  <span className="truncate" style={{ color: 'var(--text-primary)' }}>{wh.name}</span>
                  <StatusBadge status={wh.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DeveloperShell>
  );
}
