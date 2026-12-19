import { MeeroLogo } from '@meero/ui';
import Link from 'next/link';
import React from 'react';
import { PublicShell } from '@/components/shells';

export default function SignUpPage(): React.ReactElement {
  return (
    <PublicShell>
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 py-12">
        <div
          className="w-full rounded-[var(--radius-xl)] border p-8 text-center space-y-5"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <div className="flex justify-center">
            <MeeroLogo size={36} />
          </div>
          <div className="space-y-1">
            <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
              Create your Meero workspace
            </h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Sign up → Create organization → Upload policies → Activate your AI decision firewall.
            </p>
          </div>
          <div className="space-y-2.5 pt-2">
            <Link
              href="/onboarding"
              className="block w-full rounded-full py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Start Organization Setup
            </Link>
            <Link
              href="/demo"
              className="block w-full rounded-full border py-2.5 text-sm font-medium"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              Try Fictional Demo First
            </Link>
          </div>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Already have access?{' '}
            <Link href="/sign-in" className="underline" style={{ color: 'var(--accent-primary)' }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </PublicShell>
  );
}
