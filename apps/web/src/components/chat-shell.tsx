'use client';

import { MeeroLogo } from '@meero/ui';
import {
  Activity,
  Building2,
  Command,
  Database,
  HelpCircle,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  ScrollText,
  Settings,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useState } from 'react';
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
  onOpenCommands?: () => void;
  onOpenHelp?: () => void;
}

/**
 * Reference Image 2 — Simplified immersive chat-first workspace shell.
 * Soft atmospheric gradient, minimal integrated sidebar, crisp pill "+ New Chat",
 * compact floating right action rail, and COMPLETELY EMPTY upper-right corner
 * (zero human face, portrait, avatar, or assistant persona text).
 */
export function ChatShell({
  children,
  conversations = [],
  activeConversationId = null,
  onSelectConversation,
  onNewChat,
  onOpenCommands,
  onOpenHelp,
}: ChatShellProps): React.ReactElement {
  const pathname = usePathname();
  const resolvedTheme = useUiStore((s) => s.resolvedTheme);
  const setTheme = useUiStore((s) => s.setTheme);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDark = resolvedTheme === 'dark';

  const sidebarContent = (
    <div className="flex h-full flex-col px-4 py-5">
      {/* Upper-left Meero logo integrated directly into the atmosphere */}
      <div className="flex items-center justify-between px-1 pb-6">
        <Link href="/" className="meero-focus-ring rounded-md" aria-label="Meero home">
          <MeeroLogo size={26} />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full md:hidden"
          style={{ color: isDark ? 'rgba(246,242,235,0.85)' : '#1A1724' }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Rounded pill New Chat button */}
      {onNewChat ? (
        <button
          type="button"
          onClick={() => {
            onNewChat();
            setMobileOpen(false);
          }}
          className="meero-chat-pill-cta meero-focus-ring flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold shadow-sm transition-transform hover:scale-[1.01]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New Chat</span>
        </button>
      ) : (
        <Link
          href="/assistant"
          onClick={() => setMobileOpen(false)}
          className="meero-chat-pill-cta meero-focus-ring flex w-full items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold shadow-sm transition-transform hover:scale-[1.01]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>New Chat</span>
        </Link>
      )}

      {/* Conversation history directly on the atmospheric canvas */}
      <div className="mt-6 flex-1 overflow-y-auto space-y-1 pr-1">
        {conversations.length > 0 && (
          <p
            className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: isDark ? 'rgba(246,242,235,0.45)' : 'rgba(26,23,36,0.45)' }}
          >
            Recent
          </p>
        )}
        {conversations.map((conv) => {
          const active = conv.id === activeConversationId;
          return (
            <button
              key={conv.id}
              type="button"
              onClick={() => {
                onSelectConversation?.(conv.id);
                setMobileOpen(false);
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors"
              style={{
                backgroundColor: active
                  ? isDark
                    ? 'rgba(255,255,255,0.1)'
                    : 'rgba(26,23,36,0.08)'
                  : 'transparent',
                color: isDark
                  ? active
                    ? '#F6F2EB'
                    : 'rgba(246,242,235,0.72)'
                  : active
                    ? '#1A1724'
                    : 'rgba(26,23,36,0.68)',
              }}
            >
              <MessageSquare className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden="true" />
              <span className="truncate">{conv.title}</span>
            </button>
          );
        })}
      </div>

      {/* Simplified primary navigation links */}
      <div className="mt-4 space-y-1 border-t pt-4" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(26,23,36,0.1)' }}>
        {[
          { href: '/organization', label: 'Organization', icon: Building2 },
          { href: '/activity', label: 'Activity', icon: Activity },
          { href: '/overview', label: 'Advanced Controls', icon: SlidersHorizontal },
          { href: '/settings', label: 'Settings', icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors"
              style={{
                backgroundColor: active
                  ? isDark
                    ? 'rgba(255,255,255,0.1)'
                    : 'rgba(26,23,36,0.08)'
                  : 'transparent',
                color: isDark ? 'rgba(246,242,235,0.82)' : 'rgba(26,23,36,0.78)',
              }}
            >
              <Icon className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}

        {/* Compact theme pill matching bottom-left Reference 2 pill aesthetic */}
        <div className="pt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors"
            style={{
              backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(26,23,36,0.06)',
              color: isDark ? 'rgba(246,242,235,0.85)' : '#1A1724',
            }}
          >
            {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{isDark ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="meero-chat-atmosphere relative flex h-screen w-full overflow-hidden">
      {/* Integrated desktop sidebar (no hard card border) */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r" style={{ borderColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(26,23,36,0.06)' }}>
        {sidebarContent}
      </aside>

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
              {sidebarContent}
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
              backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(26,23,36,0.06)',
              color: isDark ? '#F6F2EB' : '#1A1724',
            }}
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>

        <main className="min-h-0 flex-1 flex flex-col overflow-hidden">
          {children}
        </main>

        {/* Compact floating right action rail (echoing Reference 2's right pill) */}
        <div
          className="hidden lg:flex fixed right-5 top-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-full p-1.5 backdrop-blur-md"
          style={{
            backgroundColor: isDark ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.72)',
            border: isDark ? '1px solid rgba(255,255,255,0.12)' : '1px solid rgba(26,23,36,0.08)',
            color: isDark ? 'rgba(246,242,235,0.85)' : '#1A1724',
          }}
        >
          <button
            type="button"
            onClick={onOpenCommands}
            title="Slash commands (/)"
            aria-label="Open slash commands"
            className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-black/10 dark:hover:bg-white/10"
          >
            <Command className="h-4 w-4" />
          </button>
          <Link
            href="/records"
            title="Company Records"
            aria-label="Company Records"
            className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-black/10 dark:hover:bg-white/10"
          >
            <Database className="h-4 w-4" />
          </Link>
          <Link
            href="/policies"
            title="Policies"
            aria-label="Policies"
            className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-black/10 dark:hover:bg-white/10"
          >
            <ScrollText className="h-4 w-4" />
          </Link>
        </div>

        {/* Bottom-right help button (echoing Reference 2's circular ? button) */}
        <button
          type="button"
          onClick={onOpenHelp}
          title="Help & available commands"
          aria-label="Show help and available commands"
          className="hidden lg:flex fixed right-5 bottom-5 h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-transform hover:scale-105"
          style={{
            backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.78)',
            border: isDark ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(26,23,36,0.08)',
            color: isDark ? '#F6F2EB' : '#1A1724',
          }}
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
