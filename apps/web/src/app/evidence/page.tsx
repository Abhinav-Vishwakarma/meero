import { UploadCloud } from 'lucide-react';
import React from 'react';
import { DashboardShell } from '@/components/shells';

export default function EvidencePage(): React.ReactElement {
  return (
    <DashboardShell title="My Evidence">
      <div
        className="rounded-[var(--radius-lg)] border border-dashed p-10 text-center space-y-3"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <UploadCloud
          className="mx-auto h-8 w-8"
          style={{ color: 'var(--accent-primary)' }}
          aria-hidden="true"
        />
        <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
          Upload supporting evidence
        </h2>
        <p className="mx-auto max-w-md text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Private tenant-scoped storage via Blomp S3 (path-style). Files undergo MIME + magic-byte
          validation, SHA-256 hashing, and quarantine screening before evaluation.
        </p>
      </div>
    </DashboardShell>
  );
}
