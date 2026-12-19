import React from 'react';
import { PublicShell } from '@/components/shells';

export default function TermsPage(): React.ReactElement {
  return (
    <PublicShell>
      <div className="mx-auto max-w-3xl px-4 py-12 space-y-4">
        <p className="font-mono text-xs uppercase" style={{ color: 'var(--status-warning)' }}>
          Draft — Pending Legal Review
        </p>
        <h1 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          Terms of Service
        </h1>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          Meero operates in simulation-only mode during hackathon evaluation (`HACKATHON_SIMULATION_ONLY=true`).
          No external financial transfers or destructive actions execute automatically. Final commercial terms are pending legal review.
        </p>
      </div>
    </PublicShell>
  );
}
