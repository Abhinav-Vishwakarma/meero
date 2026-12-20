'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Building2, Database, FileText, Plus, ScrollText, Users } from 'lucide-react';
import Link from 'next/link';
import React, { useState } from 'react';
import { ChatShell } from '@/components/chat-shell';
import { apiFetch } from '@/lib/api-client';

interface OrgSummary {
  id: string;
  name: string;
  industry?: string | null;
  country?: string | null;
  currencyCode?: string | null;
  onboardingCompleted?: boolean;
}

export default function OrganizationPage(): React.ReactElement {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('Technology');
  const [country, setCountry] = useState('India');
  const [currencyCode, setCurrencyCode] = useState<'INR' | 'USD'>('INR');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const orgQuery = useQuery({
    queryKey: ['organization', 'current'],
    queryFn: () => apiFetch<OrgSummary>('/api/v1/org'),
  });

  const createOrgMutation = useMutation({
    mutationFn: () =>
      apiFetch<OrgSummary>('/api/v1/orgs', {
        method: 'POST',
        body: {
          name: name.trim(),
          slug: `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now()}`,
          industry: industry.trim() || undefined,
          country: country.trim() || undefined,
          currencyCode,
        },
      }),
    onSuccess: (created) => {
      setError(null);
      setSuccess(`Organization "${created.name}" created.`);
      setName('');
      setShowCreate(false);
      void qc.invalidateQueries({ queryKey: ['organization'] });
    },
    onError: (err: unknown) => {
      setError(err instanceof Error ? err.message : 'Failed to create organization.');
    },
  });

  const org = orgQuery.data;
  const checklist = [
    { label: 'Organization profile configured', done: Boolean(org?.name), href: '/settings' },
    { label: 'Load verified company records', done: false, href: '/records' },
    { label: 'Configure & publish active policies', done: false, href: '/policies' },
    { label: 'Start making verified decisions in chat', done: true, href: '/assistant' },
  ];

  return (
    <ChatShell>
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 overflow-y-auto px-6 py-10">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-medium opacity-70" style={{ color: 'var(--text-primary)' }}>
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" /> Organization
            </p>
            <h1 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              {org?.name ?? 'Your Organization'}
            </h1>
            <p className="text-xs opacity-70" style={{ color: 'var(--text-primary)' }}>
              {org?.industry ? `${org.industry} · ` : ''}
              {org?.country ? `${org.country} · ` : ''}
              Currency: {org?.currencyCode ?? 'INR'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowCreate((v) => !v);
              setError(null);
              setSuccess(null);
            }}
            className="meero-chat-pill-cta inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" /> Create Organization
          </button>
        </div>

        {success && (
          <div className="rounded-xl border px-3 py-2 text-xs font-medium" style={{ borderColor: 'var(--status-approved)', backgroundColor: 'var(--status-approved-bg)', color: 'var(--status-approved)' }}>
            {success}
          </div>
        )}
        {error && (
          <div className="rounded-xl border px-3 py-2 text-xs font-medium" style={{ borderColor: 'var(--status-reject)', backgroundColor: 'var(--status-reject-bg)', color: 'var(--status-reject)' }}>
            {error}
          </div>
        )}

        {showCreate && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              createOrgMutation.mutate();
            }}
            className="rounded-2xl border p-5 space-y-3 backdrop-blur-md"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          >
            <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Create New Organization
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Organization name (e.g., Nexora Technologies)"
                className="rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)', color: 'var(--text-primary)' }}
              />
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="Industry"
                className="rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)', color: 'var(--text-primary)' }}
              />
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Country"
                className="rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)', color: 'var(--text-primary)' }}
              />
              <select
                value={currencyCode}
                onChange={(e) => setCurrencyCode(e.target.value as 'INR' | 'USD')}
                className="rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)', color: 'var(--text-primary)' }}
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-full border px-4 py-1.5 text-xs font-medium"
                style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createOrgMutation.isPending || !name.trim()}
                className="rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {createOrgMutation.isPending ? 'Creating…' : 'Create'}
              </button>
            </div>
          </form>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          {[
            { href: '/records', title: 'Company Records', desc: 'Employees, customers, transactions, vendors & invoices', icon: Database },
            { href: '/policies', title: 'Policies', desc: 'Create, review, diff, and publish immutable policy versions', icon: ScrollText },
            { href: '/documents', title: 'Documents', desc: 'Upload PDF, DOCX, TXT, or Markdown for Qdrant knowledge', icon: FileText },
            { href: '/members', title: 'Members & Roles', desc: 'Invite team members and manage scoped permissions', icon: Users },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="flex items-start justify-between gap-3 rounded-2xl border p-4 backdrop-blur-md transition-colors hover:bg-[var(--surface-hover)]"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    <Icon className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
                    {card.title}
                  </div>
                  <p className="text-xs opacity-70" style={{ color: 'var(--text-primary)' }}>{card.desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
              </Link>
            );
          })}
        </div>

        <div
          className="rounded-2xl border p-5 space-y-3 backdrop-blur-md"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Simplified Setup Checklist
          </h2>
          <div className="space-y-2">
            {checklist.map((step) => (
              <Link
                key={step.label}
                href={step.href}
                className="flex items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors hover:bg-[var(--surface-hover)]"
                style={{ color: 'var(--text-primary)' }}
              >
                <span>{step.done ? '✓ ' : '○ '}{step.label}</span>
                <ArrowRight className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </ChatShell>
  );
}
