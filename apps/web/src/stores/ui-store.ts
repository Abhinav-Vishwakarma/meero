import type { RoleKey } from '@meero/contracts';
import { create } from 'zustand';

export type ThemeMode = 'system' | 'light' | 'dark';

const SIDEBAR_STORAGE_KEY = 'meero:ui:sidebarCollapsed';
const THEME_STORAGE_KEY = 'meero:ui:theme';

function readPersistedSidebarCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function writePersistedSidebarCollapsed(collapsed: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
  } catch {
    // Ignore storage quota/privacy mode errors cleanly.
  }
}

function readPersistedTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
    return 'dark';
  } catch {
    return 'dark';
  }
}

function writePersistedTheme(theme: ThemeMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota/privacy mode errors cleanly.
  }
}

export interface UiState {
  sidebarOpen: boolean;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  commandPaletteOpen: boolean;
  activityDrawerOpen: boolean;
  composerDraft: string;
  theme: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  activeDemoRole: RoleKey;
  collapsedGroups: Record<string, boolean>;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setActivityDrawerOpen: (open: boolean) => void;
  setComposerDraft: (draft: string) => void;
  setTheme: (theme: ThemeMode) => void;
  setResolvedTheme: (resolved: 'light' | 'dark') => void;
  setActiveDemoRole: (role: RoleKey) => void;
  toggleGroupCollapsed: (groupId: string) => void;
  hydratePreferences: () => void;
  resetUiState: () => void;
}

const initialUiState = {
  sidebarOpen: true,
  sidebarCollapsed: false,
  mobileNavOpen: false,
  commandPaletteOpen: false,
  activityDrawerOpen: true,
  composerDraft: '',
  theme: 'dark' as ThemeMode,
  resolvedTheme: 'dark' as 'light' | 'dark',
  activeDemoRole: 'demo_superuser' as RoleKey,
  collapsedGroups: {} as Record<string, boolean>,
};

/**
 * Strictly client-side UI state store.
 * Persists ONLY non-sensitive UI preferences (sidebarCollapsed, theme) in localStorage.
 * NEVER store server data, auth tokens, evidence, or decisions here.
 */
export const useUiStore = create<UiState>()((set) => ({
  ...initialUiState,
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarCollapsed: (sidebarCollapsed) => {
    writePersistedSidebarCollapsed(sidebarCollapsed);
    set({ sidebarCollapsed });
  },
  toggleSidebarCollapsed: () =>
    set((s) => {
      const next = !s.sidebarCollapsed;
      writePersistedSidebarCollapsed(next);
      return { sidebarCollapsed: next };
    }),
  setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
  setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
  setActivityDrawerOpen: (activityDrawerOpen) => set({ activityDrawerOpen }),
  setComposerDraft: (composerDraft) => set({ composerDraft }),
  setTheme: (theme) => {
    writePersistedTheme(theme);
    const nextResolved =
      theme === 'system' && typeof window !== 'undefined'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : theme === 'light'
          ? 'light'
          : 'dark';
    set({ theme, resolvedTheme: nextResolved });
  },
  setResolvedTheme: (resolvedTheme) => set({ resolvedTheme }),
  setActiveDemoRole: (activeDemoRole) => set({ activeDemoRole }),
  toggleGroupCollapsed: (groupId) =>
    set((s) => ({
      collapsedGroups: {
        ...s.collapsedGroups,
        [groupId]: !s.collapsedGroups[groupId],
      },
    })),
  hydratePreferences: () => {
    const savedTheme = readPersistedTheme();
    const resolved =
      savedTheme === 'system' && typeof window !== 'undefined'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light'
        : savedTheme === 'light'
          ? 'light'
          : 'dark';
    set({
      sidebarCollapsed: readPersistedSidebarCollapsed(),
      theme: savedTheme,
      resolvedTheme: resolved,
    });
  },
  resetUiState: () => set({ ...initialUiState }),
}));
