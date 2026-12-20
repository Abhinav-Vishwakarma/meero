'use client';

import { useClerk, useUser } from '@clerk/nextjs';
import { MEERO_MOTION, MeeroLogo } from '@meero/ui';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Command,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  UserCircle2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useEffect } from 'react';
import {
  getVisibleNavItems,
  NAV_GROUPS,
  ROLE_DISPLAY_LABELS,
} from '@/lib/navigation-registry';
import { useUiStore } from '@/stores/ui-store';
import { CommandPalette, NavIcon } from './command-palette';

function ThemeToggleButton(): React.ReactElement {
  const resolvedTheme = useUiStore((s) => s.resolvedTheme);
  const setTheme = useUiStore((s) => s.setTheme);
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      className="meero-focus-ring inline-flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-colors hover:bg-[var(--surface-hover)]"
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

function WorkspaceProfile({ collapsed }: { collapsed: boolean }): React.ReactElement | null {
  const { user, isSignedIn } = useUser();
  const { signOut } = useClerk();
  const queryClient = useQueryClient();
  if (!isSignedIn || !user) return null;

  const name = user.fullName || user.firstName || user.primaryEmailAddress?.emailAddress || 'Signed-in user';
  const email = user.primaryEmailAddress?.emailAddress;
  return (
    <div className={`flex items-center gap-2 rounded-[var(--radius-md)] p-2 ${collapsed ? 'justify-center' : ''}`} style={{ backgroundColor: 'var(--surface-elevated)' }}>
      <UserCircle2 className="h-5 w-5 shrink-0" style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
      {!collapsed && (
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-medium" style={{ color: 'var(--text-primary)' }}>{name}</p>
          {email && <p className="truncate text-[10px]" style={{ color: 'var(--text-secondary)' }}>{email}</p>}
        </div>
      )}
      <button
        type="button"
        onClick={() => {
          queryClient.clear();
          useUiStore.getState().resetUiState();
          void signOut({ redirectUrl: '/' });
        }}
        title="Sign out"
        aria-label="Sign out"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] hover:bg-[var(--status-reject-bg)]"
        style={{ color: 'var(--status-reject)' }}
      >
        <LogOut className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function SidebarNavContent({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}): React.ReactElement {
  const pathname = usePathname();
  const activeRole = useUiStore((s) => s.activeDemoRole);
  const collapsedGroups = useUiStore((s) => s.collapsedGroups);
  const toggleGroupCollapsed = useUiStore((s) => s.toggleGroupCollapsed);

  const items = getVisibleNavItems(activeRole);

  return (
    <nav className="flex-1 space-y-4 overflow-y-auto px-2 py-2" aria-label="Workspace navigation">
      {NAV_GROUPS.map((group) => {
        const groupItems = items.filter((item) => item.group === group.id);
        if (groupItems.length === 0) return null;
        const isGroupCollapsed = Boolean(collapsedGroups[group.id]);

        return (
          <div key={group.id} className="space-y-1">
            {!collapsed && (
              <button
                type="button"
                onClick={() => toggleGroupCollapsed(group.id)}
                className="flex w-full items-center justify-between px-2 py-1 text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-muted)' }}
                aria-expanded={!isGroupCollapsed}
              >
                <span>{group.label}</span>
                {isGroupCollapsed ? (
                  <ChevronRight className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
                )}
              </button>
            )}

            {(!isGroupCollapsed || collapsed) &&
              groupItems.map((item) => {
                const isActive =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    aria-current={isActive ? 'page' : undefined}
                    className={`meero-focus-ring relative flex items-center rounded-[var(--radius-md)] text-sm font-medium transition-colors hover:bg-[var(--surface-hover)] ${
                      collapsed ? 'justify-center p-2.5' : 'gap-2.5 px-2.5 py-2'
                    }`}
                    style={{
                      backgroundColor: isActive ? 'var(--surface-elevated)' : 'transparent',
                      color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                    }}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="meero-active-nav-indicator"
                        transition={{
                          duration: MEERO_MOTION.duration.component,
                          ease: MEERO_MOTION.ease,
                        }}
                        className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full"
                        style={{ background: 'var(--brand-gradient)' }}
                        aria-hidden="true"
                      />
                    )}
                    <span
                      style={{
                        color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      <NavIcon name={item.icon} />
                    </span>
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
          </div>
        );
      })}
    </nav>
  );
}

export function PublicShell({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg)' }}>
      <header
        className="sticky top-0 z-20 border-b backdrop-blur-md"
        style={{
          borderColor: 'var(--border)',
          backgroundColor: 'color-mix(in srgb, var(--bg) 85%, transparent)',
        }}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="meero-focus-ring rounded-[var(--radius-sm)]">
            <MeeroLogo size={28} />
          </Link>
          <nav className="flex items-center gap-3 text-sm" aria-label="Primary navigation">
            <Link
              href="/docs"
              className="hidden sm:inline-flex rounded-[var(--radius-md)] px-2.5 py-1.5 font-medium transition-colors hover:bg-[var(--surface-hover)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              Docs
            </Link>
            <Link
              href="/sign-in"
              className="hidden sm:inline-flex rounded-[var(--radius-md)] px-2.5 py-1.5 font-medium transition-colors hover:bg-[var(--surface-hover)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              Sign In
            </Link>
            <Link
              href="/assistant"
              className="meero-focus-ring rounded-full px-3.5 py-1.5 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Get Started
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
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebarCollapsed = useUiStore((s) => s.toggleSidebarCollapsed);
  const mobileNavOpen = useUiStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen);
  const setCommandPaletteOpen = useUiStore((s) => s.setCommandPaletteOpen);
  const activeRole = useUiStore((s) => s.activeDemoRole);
  const hydratePreferences = useUiStore((s) => s.hydratePreferences);

  useEffect(() => {
    hydratePreferences();
  }, [hydratePreferences]);

  return (
    <div className="meero-app-atmosphere flex h-screen overflow-hidden">
      <CommandPalette />

      {/* Desktop animated collapsible sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarCollapsed ? 68 : 256 }}
        transition={{ duration: MEERO_MOTION.duration.component, ease: MEERO_MOTION.ease }}
        className="hidden md:flex shrink-0 flex-col border-r backdrop-blur-xl"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <div
          className={`flex h-12 items-center border-b px-3 ${
            sidebarCollapsed ? 'justify-center' : 'justify-between'
          }`}
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <Link href="/" className="meero-focus-ring rounded-[var(--radius-sm)]">
            <MeeroLogo size={24} showWordmark={!sidebarCollapsed} />
          </Link>
        </div>

        <SidebarNavContent collapsed={sidebarCollapsed} />

        {/* Profile & role indicator footer */}
        <div
          className={`border-t p-2.5 ${sidebarCollapsed ? 'flex justify-center' : ''}`}
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) ? (
            <WorkspaceProfile collapsed={sidebarCollapsed} />
          ) : sidebarCollapsed ? (
            <span
              title={ROLE_DISPLAY_LABELS[activeRole]}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full"
              style={{
                backgroundColor: 'var(--surface-elevated)',
                color: 'var(--accent-primary)',
              }}
            >
              <UserCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
          ) : (
            <div
              className="flex items-center gap-2.5 rounded-[var(--radius-md)] px-2 py-1.5"
              style={{ backgroundColor: 'var(--surface-elevated)' }}
            >
              <UserCircle2
                className="h-5 w-5 shrink-0"
                style={{ color: 'var(--accent-primary)' }}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                  {isDemo ? 'Demo Workspace' : 'Meero Workspace'}
                </p>
                <p className="truncate font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                  {ROLE_DISPLAY_LABELS[activeRole]}
                </p>
              </div>
            </div>
          )}
        </div>
      </motion.aside>

      {/* Mobile slide-over navigation drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
              className="absolute inset-0 bg-black/50"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: MEERO_MOTION.duration.component, ease: MEERO_MOTION.ease }}
              className="relative z-10 flex h-full w-68 max-w-[85vw] flex-col border-r"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
            >
              <div
                className="flex h-12 items-center justify-between border-b px-3"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <Link href="/" onClick={() => setMobileNavOpen(false)}>
                  <MeeroLogo size={24} />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close navigation"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] border"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <SidebarNavContent collapsed={false} onNavigate={() => setMobileNavOpen(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className="flex h-12 shrink-0 items-center justify-between gap-2 border-b px-3 backdrop-blur-xl"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <div className="flex min-w-0 items-center gap-2">
            {/* Mobile menu trigger */}
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="meero-focus-ring inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] border md:hidden"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Desktop collapse toggle */}
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="meero-focus-ring hidden md:inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] border transition-colors hover:bg-[var(--surface-hover)]"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>

            {/* Breadcrumb header */}
            <div className="flex min-w-0 items-center gap-1.5 text-sm">
              <span className="hidden sm:inline text-xs" style={{ color: 'var(--text-muted)' }}>
                {isDemo ? 'Meero' : 'Advanced Controls'} /
              </span>
              <h1 className="truncate text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/assistant"
              className="meero-focus-ring inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--surface-elevated)',
                color: 'var(--text-primary)',
              }}
            >
              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
              <span>Chat</span>
            </Link>

            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Open command palette"
              className="meero-focus-ring hidden sm:inline-flex items-center gap-1.5 rounded-[var(--radius-md)] border px-2.5 py-1 text-xs transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--surface-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              <Command className="h-3 w-3" aria-hidden="true" />
              <span>K</span>
            </button>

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
