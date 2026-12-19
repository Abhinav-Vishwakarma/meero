'use client';

import { MEERO_MOTION, MeeroLogo } from '@meero/ui';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import React, { useState } from 'react';
import { useUiStore } from '@/stores/ui-store';

const NAV_LINKS = [
  { href: '#pipeline', label: 'Pipeline' },
  { href: '#features', label: 'Features' },
  { href: '#use-cases', label: 'Use Cases' },
  { href: '#developers', label: 'API' },
  { href: '/docs', label: 'Docs' },
] as const;

export function LandingNav(): React.ReactElement {
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const [mobileOpen, setMobileOpen] = useState(false);
  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-30 px-4 pt-3">
      <div
        className="mx-auto flex h-12 max-w-6xl items-center justify-between rounded-full border px-4 backdrop-blur-md"
        style={{
          borderColor: 'var(--border)',
          backgroundColor: 'color-mix(in srgb, var(--surface) 78%, transparent)',
        }}
      >
        <Link href="/" className="meero-focus-ring rounded-sm">
          <MeeroLogo size={24} />
        </Link>

        <nav
          className="hidden md:flex items-center gap-1 rounded-full border px-2 py-1"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'color-mix(in srgb, var(--bg) 65%, transparent)',
          }}
          aria-label="Landing navigation"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3 py-1 text-xs font-medium transition-colors hover:bg-[var(--surface-hover)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/demo"
            className="hidden sm:inline-flex rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:bg-[var(--surface-hover)]"
            style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          >
            Try Demo
          </Link>
          <Link
            href="/assistant"
            className="meero-focus-ring hidden sm:inline-flex rounded-full px-3.5 py-1 text-xs font-semibold text-white"
            style={{ background: 'var(--brand-gradient)' }}
          >
            Launch App
          </Link>
          <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
            className="meero-focus-ring inline-flex h-8 w-8 items-center justify-center rounded-full border"
            style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border md:hidden"
            style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: MEERO_MOTION.duration.micro }}
            className="mx-auto mt-2 max-w-6xl rounded-[var(--radius-lg)] border p-3 md:hidden"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
            aria-label="Mobile landing navigation"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-2 flex gap-2 border-t pt-2" style={{ borderColor: 'var(--border)' }}>
                <Link
                  href="/demo"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-full border py-2 text-center text-xs font-medium"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                >
                  Try Demo
                </Link>
                <Link
                  href="/assistant"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-full py-2 text-center text-xs font-semibold text-white"
                  style={{ background: 'var(--brand-gradient)' }}
                >
                  Launch App
                </Link>
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
