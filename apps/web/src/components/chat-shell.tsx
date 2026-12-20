'use client';

import { useClerk, useUser } from '@clerk/nextjs';
import { MeeroLogo } from '@meero/ui';
import { useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  Building2,
  Check,
  Command,
  Copy,
  Database,
  FlaskConical,
  HelpCircle,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  ScrollText,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  Trash2,
  UserCircle2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { API_BASE_URL } from '@/lib/api-client';
import { useUiStore } from '@/stores/ui-store';

export interface ChatSidebarConversation {
  id: string;
  title: string;
  updatedAt?: string;
}

interface ChatShellProps {
  children: React.ReactNode;
  conversations?: ChatSidebarConversation[];
  activeConversationId?: string | null;
  onSelectConversation?: (id: string) => void;
  onNewChat?: () => void;
  onRenameConversation?: (id: string, title: string) => void;
  onDeleteConversation?: (id: string) => void;
  onOpenCommands?: () => void;
  onOpenHelp?: () => void;
}

function ClerkProfileRow({ collapsed }: { collapsed: boolean }): React.ReactElement | null {
  const { user, isSignedIn } = useUser();
  const { signOut } = useClerk();
  const queryClient = useQueryClient();

  if (!isSignedIn || !user) return null;
  const displayName = user.fullName || user.firstName || user.primaryEmailAddress?.emailAddress || 'User';
  const email = user.primaryEmailAddress?.emailAddress ?? '';

  return (
    <div
      className={`mt-2 flex items-center rounded-xl p-1.5 ${
        collapsed ? 'flex-col gap-1.5' : 'justify-between gap-2'
      }`}
      style={{ backgroundColor: 'var(--surface-elevated)' }}
    >
      <div className="flex min-w-0 items-center gap-2">
        <UserCircle2 className="h-5 w-5 shrink-0" style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              {displayName}
            </p>
            {email && (
              <p className="truncate text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                {email}
              </p>
            )}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => {
          queryClient.clear();
          useUiStore.getState().resetUiState();
          void signOut({ redirectUrl: '/' });
        }}
        title="Sign out"
        aria-label="Sign out"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-[var(--status-reject-bg)]"
        style={{ color: 'var(--status-reject)' }}
      >
        <LogOut className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

/**
 * Simplified immersive chat-first workspace shell.
 * - Collapsible sidebar (expanded w-64 <-> icon-only w-[68px]) persisted in localStorage.
 * - Searchable conversation list with three-dot Rename / Copy Link / Delete menu.
 * - Completely empty upper-right corner (zero human face, avatar, or persona text).
 */
export function ChatShell({
  children,
  conversations = [],
  activeConversationId = null,
  onSelectConversation,
  onNewChat,
  onRenameConversation,
  onDeleteConversation,
  onOpenCommands,
  onOpenHelp,
}: ChatShellProps): React.ReactElement {
  const pathname = usePathname();
  const resolvedTheme = useUiStore((s) => s.resolvedTheme);
  const setTheme = useUiStore((s) => s.setTheme);
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebarCollapsed = useUiStore((s) => s.toggleSidebarCollapsed);
  const hydratePreferences = useUiStore((s) => s.hydratePreferences);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    hydratePreferences();
  }, [hydratePreferences]);

  const isDark = resolvedTheme === 'dark';
  const filteredConvs = search.trim()
    ? conversations.filter((c) => c.title.toLowerCase().includes(search.trim().toLowerCase()))
    : conversations;

  const handleCopyLink = async (id: string) => {
    try {
      const url = `${window.location.origin}/assistant?conversationId=${encodeURIComponent(id)}`;
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard failure cleanly.
    }
    setMenuOpenId(null);
  };

  const renderSidebar = (collapsed: boolean, isMobile = false) => (
    <div className={`flex h-full flex-col py-5 ${collapsed ? 'px-2 items-center' : 'px-3.5'}`}>
      {/* Top logo + collapse toggle */}
      <div className={`flex w-full items-center pb-5 ${collapsed ? 'flex-col gap-3' : 'justify-between px-1'}`}>
        <Link href="/" className="meero-focus-ring rounded-md" aria-label="Meero home">
          <MeeroLogo size={26} showWordmark={!collapsed} />
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full"
            style={{ color: isDark ? 'rgba(241,246,255,0.85)' : '#0B1220' }}
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="meero-focus-ring inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-white/10"
            style={{ color: isDark ? 'rgba(241,246,255,0.72)' : 'rgba(11,18,32,0.72)' }}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* New Chat button */}
      {onNewChat ? (
        <button
          type="button"
          onClick={() => {
            onNewChat();
            setMobileOpen(false);
          }}
          title="New Chat"
          aria-label="New Chat"
          className={`meero-chat-pill-cta meero-focus-ring flex items-center justify-center gap-2 rounded-full text-xs font-semibold shadow-sm transition-transform hover:scale-[1.02] ${
            collapsed ? 'h-10 w-10 p-0' : 'w-full px-4 py-2.5'
          }`}
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>New Chat</span>}
        </button>
      ) : (
        <Link
          href="/assistant"
          onClick={() => setMobileOpen(false)}
          title="New Chat"
          aria-label="New Chat"
          className={`meero-chat-pill-cta meero-focus-ring flex items-center justify-center gap-2 rounded-full text-xs font-semibold shadow-sm transition-transform hover:scale-[1.02] ${
            collapsed ? 'h-10 w-10 p-0' : 'w-full px-4 py-2.5'
          }`}
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>New Chat</span>}
        </Link>
      )}

      {/* Search & Recent Conversations */}
      {!collapsed && (
        <div className="mt-5 flex min-h-0 flex-1 flex-col">
          {conversations.length > 0 && (
            <div
              className="mb-2.5 flex items-center gap-2 rounded-xl border px-2.5 py-1.5"
              style={{
                borderColor: isDark ? 'rgba(96,181,255,0.14)' : 'rgba(15,23,42,0.09)',
                backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.65)',
              }}
            >
              <Search className="h-3.5 w-3.5 shrink-0 opacity-55" aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search chats…"
                aria-label="Search conversations"
                className="w-full bg-transparent text-[11px] focus:outline-none"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>
          )}

          <div className="flex-1 space-y-1 overflow-y-auto pr-0.5">
            {filteredConvs.length > 0 && (
              <p
                className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider"
                style={{ color: isDark ? 'rgba(241,246,255,0.45)' : 'rgba(11,18,32,0.45)' }}
              >
                Recent
              </p>
            )}

            {filteredConvs.map((conv) => {
              const active = conv.id === activeConversationId;
              const isEditing = editingId === conv.id;
              const isConfirmingDelete = confirmDeleteId === conv.id;

              return (
                <div
                  key={conv.id}
                  className="group relative flex items-center rounded-xl transition-colors"
                  style={{
                    backgroundColor: active
                      ? isDark
                        ? 'rgba(96,181,255,0.14)'
                        : 'rgba(29,111,226,0.1)'
                      : 'transparent',
                  }}
                >
                  {isEditing ? (
                    <form
                      className="flex w-full items-center gap-1 px-2 py-1.5"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (editTitle.trim()) {
                          onRenameConversation?.(conv.id, editTitle.trim());
                        }
                        setEditingId(null);
                      }}
                    >
                      <input
                        autoFocus
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="min-w-0 flex-1 rounded bg-white/10 px-1.5 py-0.5 text-xs focus:outline-none"
                        style={{ color: 'var(--text-primary)' }}
                      />
                      <button type="submit" aria-label="Save title" className="p-0.5 opacity-80 hover:opacity-100">
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => setEditingId(null)} aria-label="Cancel rename" className="p-0.5 opacity-60 hover:opacity-100">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  ) : isConfirmingDelete ? (
                    <div className="flex w-full items-center justify-between gap-1 px-2 py-1.5 text-[11px]">
                      <span className="truncate font-medium" style={{ color: 'var(--status-reject)' }}>Delete chat?</span>
                      <span className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteConversation?.(conv.id);
                            setConfirmDeleteId(null);
                            setMenuOpenId(null);
                          }}
                          className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-white"
                          style={{ backgroundColor: 'var(--status-reject)' }}
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded border px-1.5 py-0.5 text-[10px]"
                          style={{ borderColor: 'var(--border)' }}
                        >
                          No
                        </button>
                      </span>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectConversation?.(conv.id);
                          setMobileOpen(false);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2 text-left text-xs"
                        style={{
                          color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                        }}
                      >
                        <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-65" aria-hidden="true" />
                        <span className="truncate">{conv.title}</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuOpenId((prev) => (prev === conv.id ? null : conv.id));
                        }}
                        aria-label={`Actions for ${conv.title}`}
                        className="mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 hover:bg-white/10"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <MoreHorizontal className="h-3.5 w-3.5" />
                      </button>

                      {menuOpenId === conv.id && (
                        <div
                          className="absolute right-1 top-full z-30 mt-1 w-36 rounded-xl border p-1 shadow-xl backdrop-blur-xl"
                          style={{
                            borderColor: 'var(--border)',
                            backgroundColor: isDark ? 'rgba(7,16,36,0.96)' : 'rgba(255,255,255,0.96)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(conv.id);
                              setEditTitle(conv.title);
                              setMenuOpenId(null);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] hover:bg-[var(--surface-hover)]"
                          >
                            <Pencil className="h-3 w-3" /> Rename
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopyLink(conv.id)}
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] hover:bg-[var(--surface-hover)]"
                          >
                            <Copy className="h-3 w-3" /> {copiedId === conv.id ? 'Copied!' : 'Copy link'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(conv.id);
                              setMenuOpenId(null);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] hover:bg-[var(--status-reject-bg)]"
                            style={{ color: 'var(--status-reject)' }}
                          >
                            <Trash2 className="h-3 w-3" /> Delete
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}

            {filteredConvs.length === 0 && conversations.length > 0 && (
              <p className="px-2 py-3 text-[11px] opacity-55">No matching conversations.</p>
            )}
          </div>
        </div>
      )}

      {collapsed && <div className="flex-1" />}

      {/* Primary navigation links */}
      <div
        className={`mt-4 space-y-1 border-t pt-4 w-full ${collapsed ? 'flex flex-col items-center' : ''}`}
        style={{ borderColor: isDark ? 'rgba(96,181,255,0.12)' : 'rgba(15,23,42,0.08)' }}
      >
        {[
          { href: '/organization', label: 'Organization', icon: Building2 },
          { href: '/activity', label: 'Activity', icon: Activity },
          { href: '/developer/judge', label: 'Bulk Judge Testing', icon: FlaskConical },
          { href: '/overview', label: 'Advanced Controls', icon: SlidersHorizontal },
          { href: '/settings', label: 'Settings', icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              aria-label={item.label}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center rounded-xl text-xs font-medium transition-colors hover:bg-[var(--surface-hover)] ${
                collapsed ? 'h-9 w-9 justify-center' : 'gap-2.5 px-2.5 py-2'
              }`}
              style={{
                backgroundColor: active
                  ? isDark
                    ? 'rgba(96,181,255,0.14)'
                    : 'rgba(29,111,226,0.1)'
                  : 'transparent',
                color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              <Icon className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}

        <a
          href={`${API_BASE_URL}/docs`}
          target="_blank"
          rel="noopener noreferrer"
          title="Swagger API Docs"
          aria-label="Swagger API Docs"
          className={`flex items-center rounded-xl text-xs font-medium transition-colors hover:bg-[var(--surface-hover)] ${
            collapsed ? 'h-9 w-9 justify-center' : 'gap-2.5 px-2.5 py-2'
          }`}
          style={{ color: 'var(--text-secondary)' }}
        >
          <Command className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
          {!collapsed && <span className="truncate">Swagger API</span>}
        </a>

        <div className={`pt-2 ${collapsed ? '' : 'flex items-center'}`}>
          <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full text-[11px] font-medium transition-colors hover:bg-[var(--surface-hover)] ${
              collapsed ? 'h-9 w-9' : 'px-3 py-1.5'
            }`}
            style={{
              backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.06)',
              color: 'var(--text-primary)',
            }}
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            {!collapsed && <span>{isDark ? 'Light' : 'Dark'}</span>}
          </button>
        </div>

        {Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) && (
          <ClerkProfileRow collapsed={collapsed} />
        )}
      </div>
    </div>
  );

  return (
    <div className="meero-chat-atmosphere relative flex h-screen w-full overflow-hidden">
      {/* Animated collapsible desktop sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: sidebarCollapsed ? 68 : 260 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="hidden md:flex shrink-0 flex-col border-r"
        style={{
          borderColor: isDark ? 'rgba(96,181,255,0.1)' : 'rgba(15,23,42,0.07)',
        }}
      >
        {renderSidebar(sidebarCollapsed)}
      </motion.aside>

      {/* Mobile slide-over drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Workspace menu">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.22 }}
              className="meero-chat-atmosphere relative z-10 h-full w-72 max-w-[85vw] shadow-2xl"
            >
              {renderSidebar(false, true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Spacious central canvas — upper-right intentionally empty (no avatar/face) */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="flex h-12 shrink-0 items-center px-4 md:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full"
            style={{
              backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.06)',
              color: 'var(--text-primary)',
            }}
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>

        <main className="min-h-0 flex-1 flex flex-col overflow-hidden">{children}</main>

        {/* Compact floating right action rail */}
        <div
          className="hidden lg:flex fixed right-5 top-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-full p-1.5 backdrop-blur-md"
          style={{
            backgroundColor: isDark ? 'rgba(7,16,36,0.72)' : 'rgba(255,255,255,0.78)',
            border: isDark ? '1px solid rgba(96,181,255,0.2)' : '1px solid rgba(15,23,42,0.08)',
            color: 'var(--text-primary)',
          }}
        >
          <button
            type="button"
            onClick={onOpenCommands}
            title="Slash commands (/)"
            aria-label="Open slash commands"
            className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[var(--surface-hover)]"
          >
            <Command className="h-4 w-4" />
          </button>
          <Link
            href="/records"
            title="Company Records"
            aria-label="Company Records"
            className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[var(--surface-hover)]"
          >
            <Database className="h-4 w-4" />
          </Link>
          <Link
            href="/policies"
            title="Policies"
            aria-label="Policies"
            className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-[var(--surface-hover)]"
          >
            <ScrollText className="h-4 w-4" />
          </Link>
        </div>

        <button
          type="button"
          onClick={onOpenHelp}
          title="Help & available commands"
          aria-label="Show help and available commands"
          className="hidden lg:flex fixed right-5 bottom-5 h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-transform hover:scale-105"
          style={{
            backgroundColor: isDark ? 'rgba(7,16,36,0.78)' : 'rgba(255,255,255,0.82)',
            border: isDark ? '1px solid rgba(96,181,255,0.22)' : '1px solid rgba(15,23,42,0.09)',
            color: 'var(--text-primary)',
          }}
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
