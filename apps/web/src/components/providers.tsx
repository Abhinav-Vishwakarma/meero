'use client';

import { ClerkProvider, useAuth } from '@clerk/nextjs';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import React, { useEffect, useState } from 'react';
import { setClerkTokenGetter } from '@/lib/api-client';
import { useUiStore } from '@/stores/ui-store';

function ClerkTokenBridge(): null {
  const { getToken, isSignedIn } = useAuth();

  useEffect(() => {
    if (isSignedIn) {
      setClerkTokenGetter(() => getToken());
    } else {
      setClerkTokenGetter(null);
    }
    return () => setClerkTokenGetter(null);
  }, [getToken, isSignedIn]);

  return null;
}

export function AppProviders({ children }: { children: React.ReactNode }): React.ReactElement {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: (failureCount, error) => {
              if (failureCount >= 2) return false;
              const status = (error as { statusCode?: number }).statusCode;
              if (status && status >= 400 && status < 500) return false;
              return true;
            },
          },
          mutations: {
            retry: false,
          },
        },
      }),
  );

  const theme = useUiStore((s) => s.theme);
  const hydratePreferences = useUiStore((s) => s.hydratePreferences);
  const setResolvedTheme = useUiStore((s) => s.setResolvedTheme);

  useEffect(() => {
    hydratePreferences();
  }, [hydratePreferences]);

  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = (mode: 'light' | 'dark') => {
      root.classList.toggle('dark', mode === 'dark');
      root.style.colorScheme = mode;
      setResolvedTheme(mode);
    };

    if (theme === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      applyTheme(mq.matches ? 'dark' : 'light');
      const handler = (e: MediaQueryListEvent) => applyTheme(e.matches ? 'dark' : 'light');
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }

    applyTheme(theme);
    return undefined;
  }, [theme, setResolvedTheme]);

  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  const inner = (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </MotionConfig>
  );

  if (!publishableKey) {
    return inner;
  }

  return (
    <ClerkProvider publishableKey={publishableKey}>
      <ClerkTokenBridge />
      {inner}
    </ClerkProvider>
  );
}
