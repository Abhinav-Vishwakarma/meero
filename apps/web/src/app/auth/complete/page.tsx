'use client';

import { useAuth, useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';
import { apiFetch } from '@/lib/api-client';

/** Provisions the authenticated Clerk subject before any tenant-scoped request is made. */
export default function AuthCompletePage(): React.ReactElement {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || started.current) return;
    started.current = true;

    const provision = async () => {
      try {
        const token = await getToken();
        await apiFetch('/api/v1/auth/bootstrap', {
          method: 'POST',
          token,
          body: {
            displayName: user?.fullName || user?.firstName || undefined,
            email: user?.primaryEmailAddress?.emailAddress,
          },
        });
        router.replace('/assistant');
      } catch (cause: unknown) {
        setError(cause instanceof Error ? cause.message : 'We could not set up your workspace.');
        started.current = false;
      }
    };
    void provision();
  }, [getToken, isLoaded, isSignedIn, retryNonce, router, user]);

  return (
    <main className="flex min-h-screen items-center justify-center px-4" style={{ backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}>
      <div className="w-full max-w-sm rounded-2xl border p-6 text-center" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}>
        <h1 className="text-base font-semibold">Preparing your Meero workspace</h1>
        {error ? (
          <>
            <p className="mt-2 text-sm" style={{ color: 'var(--status-reject)' }}>{error}</p>
            <button type="button" onClick={() => { started.current = false; setError(null); setRetryNonce((value) => value + 1); }} className="mt-4 rounded-full px-4 py-2 text-xs font-semibold text-white" style={{ backgroundColor: 'var(--accent-primary)' }}>
              Try again
            </button>
          </>
        ) : (
          <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>Signing you in securely…</p>
        )}
      </div>
    </main>
  );
}
