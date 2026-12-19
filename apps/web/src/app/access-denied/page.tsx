import Link from 'next/link';
import React from 'react';
import { PublicShell } from '@/components/shells';

export default function AccessDeniedPage(): React.ReactElement {
  return (
    <PublicShell>
      <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-4">
        <p className="font-mono text-xs uppercase" style={{ color: 'var(--status-rejected)' }}>
          403 · Access Denied
        </p>
        <h1 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          You do not have permission to view this resource.
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Authorization is enforced server-side across organization boundaries. Contact your Organization Admin to request access.
        </p>
        <Link
          href="/overview"
          className="inline-flex rounded-full px-5 py-2 text-xs font-semibold text-white"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          Return to Workspace
        </Link>
      </div>
    </PublicShell>
  );
}
