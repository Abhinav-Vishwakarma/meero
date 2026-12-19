import Link from 'next/link';
import React from 'react';
import { PublicShell } from '@/components/shells';

export default function NotFoundPage(): React.ReactElement {
  return (
    <PublicShell>
      <div className="mx-auto max-w-lg px-4 py-20 text-center space-y-4">
        <p className="font-mono text-xs uppercase" style={{ color: 'var(--accent-primary)' }}>
          404 · Not Found
        </p>
        <h1 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          Page not found
        </h1>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          The requested page does not exist or has moved.
        </p>
        <Link
          href="/"
          className="inline-flex rounded-full px-5 py-2 text-xs font-semibold text-white"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          Go Home
        </Link>
      </div>
    </PublicShell>
  );
}
