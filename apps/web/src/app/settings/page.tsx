'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import { ErrorState, LoadingState, PageHeader } from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import { useUiStore } from '@/stores/ui-store';

interface OrgData {
  id: string;
  name: string;
  slug: string;
  isDemo: boolean;
  settingsJson: {
    description?: string;
    industry?: string;
    currencyCode?: string;
    timezone?: string;
    retentionDays?: number;
  };
}

export default function SettingsPage(): React.ReactElement {
  const qc = useQueryClient();
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [timezone, setTimezone] = useState('UTC');
  const [saved, setSaved] = useState(false);

  const query = useQuery({
    queryKey: queryKeys.org.current(),
    queryFn: () => apiFetch<OrgData>('/api/v1/org'),
  });

  useEffect(() => {
    if (query.data) {
      setName(query.data.name);
      setDescription(query.data.settingsJson.description ?? '');
      setCurrencyCode(query.data.settingsJson.currencyCode ?? 'USD');
      setTimezone(query.data.settingsJson.timezone ?? 'UTC');
    }
  }, [query.data]);

  const saveMut = useMutation({
    mutationFn: () =>
      apiFetch('/api/v1/org', {
        method: 'PATCH',
        body: { name, description, currencyCode, timezone },
      }),
    onSuccess: () => {
      setSaved(true);
      void qc.invalidateQueries({ queryKey: queryKeys.org.current() });
    },
  });

  if (query.isLoading) return <DashboardShell title="Settings"><LoadingState /></DashboardShell>;
  if (query.isError) return <DashboardShell title="Settings"><ErrorState message="Failed to load settings." /></DashboardShell>;

  return (
    <DashboardShell title="Settings">
      <PageHeader title="Organization & Preferences" description="Update workspace metadata, defaults, and appearance." />

      <div className="max-w-2xl space-y-5">
        <div
          className="rounded-[var(--radius-xl)] border p-5 space-y-4"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Organization Settings
          </h3>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSaved(false);
            }}
            placeholder="Organization name"
            className="w-full rounded-[var(--radius-md)] border px-3 py-2 text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
          />
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description"
            className="w-full rounded-[var(--radius-md)] border px-3 py-2 text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value.toUpperCase())}
              placeholder="Currency (e.g. USD)"
              maxLength={3}
              className="rounded-[var(--radius-md)] border px-3 py-2 text-xs font-mono"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
            />
            <input
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              placeholder="Timezone (e.g. UTC)"
              className="rounded-[var(--radius-md)] border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => saveMut.mutate()}
              className="rounded-full px-5 py-2 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Save Settings
            </button>
            {saved && <span className="text-xs" style={{ color: 'var(--status-approved)' }}>Saved!</span>}
          </div>
        </div>

        <div
          className="rounded-[var(--radius-xl)] border p-5 space-y-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Appearance
          </h3>
          <div className="flex gap-2">
            {(['system', 'dark', 'light'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setTheme(mode)}
                className="rounded-full border px-4 py-1.5 text-xs font-medium capitalize"
                style={{
                  borderColor: theme === mode ? 'var(--accent-primary)' : 'var(--border)',
                  backgroundColor: theme === mode ? 'var(--surface-elevated)' : 'transparent',
                  color: 'var(--text-primary)',
                }}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
