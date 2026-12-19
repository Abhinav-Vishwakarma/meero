'use client';

import { MeeroLogo } from '@meero/ui';
import {
  FileText,
  History,
  LayoutDashboard,
  MessageSquare,
  Moon,
  PanelLeft,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import Link from 'next/link';
import React from 'react';
import { useUiStore } from '@/stores/ui-store';

function ThemeToggleButton(): React.ReactElement {
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] border transition-colors"
      style={{
        borderColor: 'var(--border)',
        backgroundColor: 'var(--surface)',
        color: 'var(--text-primary)',
      }}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

const NAV_ITEMS = [
  { href: '/assistant', label: 'Assistant', Icon: MessageSquare },
  { href: '/conversations', label: 'Conversations', Icon: History },
  { href: '/requests', label: 'My Requests', Icon: FileText },
  { href: '/evidence', label: 'My Evidence', Icon: ShieldCheck },
  { href: '/demo', label: 'Demo Workspace', Icon: Sparkles },
] as const;

export function PublicShell({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg)' }}>
      <header
        className="sticky top-0 z-20 border-b backdrop-blur-sm"
        style={{
          borderColor: 'var(--border)',
          backgroundColor: 'color-mix(in srgb, var(--bg) 88%, transparent)',
        }}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="focus:outline-none">
            <MeeroLogo size={28} />
          </Link>
          <nav className="flex items-center gap-3 text-sm" aria-label="Primary navigation">
            <Link
              href="/demo"
              className="hidden sm:inline-flex rounded-[var(--radius-md)] px-3 py-1.5 font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              Demo
            </Link>
            <Link
              href="/assistant"
              className="rounded-[var(--radius-md)] px-3 py-1.5 font-medium text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Open Assistant
            </Link>
            <ThemeToggleButton />
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer
        className="border-t py-6 text-center text-xs"
        style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
      >
        Meero — Multi-source Evidence Evaluation and Risk Orchestration · Verify before you act.
      </footer>
    </div>
  );
}

export function ConversationalShell({
  children,
  title = 'Employee Assistant',
  isDemo = false,
}: {
  children: React.ReactNode;
  title?: string;
  isDemo?: boolean;
}): React.ReactElement {
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: 'var(--bg)' }}>
      {sidebarOpen && (
        <aside
          className="hidden md:flex w-64 shrink-0 flex-col border-r p-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          aria-label="Workspace navigation"
        >
          <div className="flex items-center justify-between px-2 pb-4">
            <Link href="/">
              <MeeroLogo size={24} />
            </Link>
          </div>
          <nav className="flex-1 space-y-1">
            {NAV_ITEMS.map(({ href, label, Icon }) => (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium transition-colors"
                style={{ color: 'var(--text-primary)' }}
              >
                <Icon className="h-4 w-4" style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
                {label}
              </Link>
            ))}
          </nav>
          <div
            className="mt-auto rounded-[var(--radius-md)] border p-2.5 text-xs"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface-elevated)',
              color: 'var(--text-secondary)',
            }}
          >
            Role-aware nav (UX hint only). Backend authorization is authoritative.
          </div>
        </aside>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {isDemo && (
          <div
            className="flex items-center justify-center gap-2 border-b px-3 py-1.5 text-xs font-medium"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--status-escalated-bg)',
              color: 'var(--status-escalated)',
            }}
            role="status"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Isolated Demo Workspace — Fictional Data &amp; Simulated Actions Only
          </div>
        )}
        <header
          className="flex h-12 shrink-0 items-center justify-between border-b px-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Toggle sidebar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] border"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              <PanelLeft className="h-4 w-4" />
            </button>
            <h1 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              {title}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggleButton />
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}

export function DashboardShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <ConversationalShell title={title}>
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
          <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Management View</span>
        </div>
        {children}
      </div>
    </ConversationalShell>
  );
}

export function DemoShell({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <ConversationalShell title="Demo Workspace" isDemo>
      {children}
    </ConversationalShell>
  );
}

export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}): React.ReactElement {
  return <DashboardShell title={`Admin · ${title}`}>{children}</DashboardShell>;
}

export function DeveloperShell({ children }: { children: React.ReactNode }): React.ReactElement {
  return <DashboardShell title="Developer Console">{children}</DashboardShell>;
}
