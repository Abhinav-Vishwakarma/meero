'use client';

import { RECORD_SCHEMAS } from '@meero/contracts';
import { ArrowRight, Database } from 'lucide-react';
import Link from 'next/link';
import React from 'react';
import { PageHeader } from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';

export default function RecordsHubPage(): React.ReactElement {
  const schemas = Object.values(RECORD_SCHEMAS);

  return (
    <DashboardShell title="Company Records">
      <PageHeader
        title="Company Records Hub"
        description="Schema-driven authoritative records with CSV templates, dynamic AI CSV prompt generation, validated bulk import, and verification workflows."
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {schemas.map((schema) => (
          <Link
            key={schema.type}
            href={`/records/${schema.type}`}
            className="group rounded-[var(--radius-xl)] border p-5 transition-colors hover:bg-[var(--surface-hover)] space-y-2.5"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          >
            <div className="flex items-center justify-between">
              <Database className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
              <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
                {schema.fields.length} fields
              </span>
            </div>
            <div>
              <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {schema.pluralLabel}
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {schema.description}
              </p>
            </div>
            <div
              className="inline-flex items-center gap-1 text-xs font-medium"
              style={{ color: 'var(--accent-primary)' }}
            >
              Manage records <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        ))}
      </div>
    </DashboardShell>
  );
}
