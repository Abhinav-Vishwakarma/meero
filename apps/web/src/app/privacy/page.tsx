import React from 'react';
import { PublicShell } from '@/components/shells';

export default function PrivacyPage(): React.ReactElement {
  return (
    <PublicShell>
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-4">
        <p className="font-mono text-xs uppercase" style={{ color: 'var(--status-warning)' }}>
          Draft — Pending Legal Review
        </p>
        <h1 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          Privacy Policy
        </h1>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          This draft outlines how Meero handles organization-scoped data, uploaded documents,
          and audit records. All tenant data is isolated by organization ID, stored privately,
          and never used to train external foundation models. Final legal terms require counsel review prior to production launch.
        </p>
      </div>
    </PublicShell>
  );
}
