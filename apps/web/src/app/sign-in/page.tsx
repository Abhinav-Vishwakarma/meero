import { MeeroLogo } from '@meero/ui';
import Link from 'next/link';
import React from 'react';
import { PublicShell } from '@/components/shells';

export default function SignInPage(): React.ReactElement {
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
              Sign in to Meero
            </h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Clerk authentication protects organization workspaces. You can also explore immediately in the isolated Demo Workspace.
            </p>
          </div>
          <div className="space-y-2.5 pt-2">
            <Link
              href="/overview"
              className="block w-full rounded-full py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Enter Demo Workspace
            </Link>
            <Link
              href="/onboarding"
              className="block w-full rounded-full border py-2.5 text-sm font-medium"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              Set Up Organization
            </Link>
          </div>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            New to Meero?{' '}
            <Link href="/sign-up" className="underline" style={{ color: 'var(--accent-primary)' }}>
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </PublicShell>
  );
}
