'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { PageHeader } from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';

export default function OnboardingPage(): React.ReactElement {
  const router = useRouter();
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [industry, setIndustry] = useState('Financial Services');
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [timezone, setTimezone] = useState('UTC');
  const [error, setError] = useState<string | null>(null);

  const createOrgMut = useMutation({
    mutationFn: () =>
      apiFetch('/api/v1/orgs', {
        method: 'POST',
        body: {
          name: name.trim(),
          slug: slug.trim().toLowerCase(),
          industry,
          currencyCode,
          timezone,
        },
      }),
    onSuccess: () => router.push('/documents'),
    onError: (err: unknown) => setError(err instanceof Error ? err.message : 'Failed to create organization.'),
  });

  return (
    <DashboardShell title="Organization Onboarding">
      <PageHeader
        title="Guided Organization Setup"
        description="Configure your organization, baseline departments, and draft policy templates before uploading company documents."
      />
      <div
        className="max-w-xl rounded-[var(--radius-xl)] border p-6 space-y-4"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
            Organization Name
          </label>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!slug) {
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
              }
            }}
            placeholder="Acme Financial Corp"
            className="w-full rounded-[var(--radius-md)] border px-3 py-2 text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
            Workspace Slug
          </label>
          <input
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="acme-financial"
            className="w-full rounded-[var(--radius-md)] border px-3 py-2 text-xs font-mono"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <input
            value={industry}
            onChange={(e) => setIndustry(e.target.value)}
            placeholder="Industry"
            className="rounded-[var(--radius-md)] border px-3 py-2 text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
          />
          <input
            value={currencyCode}
            onChange={(e) => setCurrencyCode(e.target.value.toUpperCase())}
            maxLength={3}
            placeholder="USD"
            className="rounded-[var(--radius-md)] border px-3 py-2 text-xs font-mono"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
          />
          <input
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            placeholder="UTC"
            className="rounded-[var(--radius-md)] border px-3 py-2 text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
          />
        </div>
        {error && <p className="text-xs font-medium" style={{ color: 'var(--status-rejected)' }}>{error}</p>}
        <button
          type="button"
          disabled={!name.trim() || !slug.trim() || createOrgMut.isPending}
          onClick={() => createOrgMut.mutate()}
          className="rounded-full px-5 py-2 text-xs font-semibold text-white disabled:opacity-40"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          Create Workspace &amp; Continue →
        </button>
      </div>
    </DashboardShell>
  );
}
