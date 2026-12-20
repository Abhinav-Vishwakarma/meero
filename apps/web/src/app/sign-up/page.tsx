'use client';

import { SignUp, useAuth } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import React, { useEffect } from 'react';
import { BackButton } from '@/components/shared-ui';
import { PublicShell } from '@/components/shells';

function SignedInRedirect(): null {
  const { isSignedIn, isLoaded } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.replace('/auth/complete');
    }
  }, [isLoaded, isSignedIn, router]);

  return null;
}

export default function SignUpPage(): React.ReactElement {
  const hasClerkKey = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  return (
    <PublicShell>
      <div className="mx-auto flex min-h-[75vh] max-w-md flex-col items-center justify-center px-4 py-12 gap-4">
        <div className="w-full">
          <BackButton href="/" label="Back to Home" />
        </div>
        {hasClerkKey ? (
          <>
            <SignedInRedirect />
            <SignUp
              routing="hash"
              signInUrl="/sign-in"
              forceRedirectUrl="/auth/complete"
              fallbackRedirectUrl="/auth/complete"
            />
          </>
        ) : (
          <div
            className="w-full rounded-2xl border p-6 text-center text-sm space-y-2"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }}
          >
            <h1 className="text-lg font-semibold">Clerk Not Configured</h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Set <code>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and <code>CLERK_SECRET_KEY</code> in your <code>.env</code> file and restart the dev server.
            </p>
          </div>
        )}
      </div>
    </PublicShell>
  );
}
