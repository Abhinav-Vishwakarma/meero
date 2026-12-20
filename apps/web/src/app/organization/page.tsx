'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Building2, Database, FileText, ScrollText, Users } from 'lucide-react';
import Link from 'next/link';
import React from 'react';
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
  const orgQuery = useQuery({
    queryKey: ['organization', 'current'],
    queryFn: () => apiFetch<OrgSummary>('/api/v1/organizations/current'),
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
            Currency: {org?.currencyCode ?? 'USD'}
          </p>
        </div>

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
                className="flex items-start justify-between gap-3 rounded-2xl border p-4 backdrop-blur-md transition-colors hover:bg-white/10"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'color-mix(in srgb, var(--surface) 60%, transparent)',
                }}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    <Icon className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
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
          style={{
            borderColor: 'var(--border)',
            backgroundColor: 'color-mix(in srgb, var(--surface) 60%, transparent)',
          }}
        >
          <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Simplified Setup Checklist
          </h2>
          <div className="space-y-2">
            {checklist.map((step) => (
              <Link
                key={step.label}
                href={step.href}
                className="flex items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors hover:bg-white/10"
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
