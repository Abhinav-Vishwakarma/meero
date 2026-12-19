import type { RoleKey } from '@meero/contracts';
import { create } from 'zustand';

export type ThemeMode = 'system' | 'light' | 'dark';

const SIDEBAR_STORAGE_KEY = 'meero:ui:sidebarCollapsed';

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

export interface UiState {
  sidebarOpen: boolean;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  commandPaletteOpen: boolean;
  activityDrawerOpen: boolean;
  composerDraft: string;
  theme: ThemeMode;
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
  theme: 'system' as ThemeMode,
  activeDemoRole: 'demo_superuser' as RoleKey,
  collapsedGroups: {} as Record<string, boolean>,
};

/**
 * Strictly client-side UI state store.
 * Persists ONLY the non-sensitive sidebarCollapsed boolean in localStorage.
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
  setTheme: (theme) => set({ theme }),
  setActiveDemoRole: (activeDemoRole) => set({ activeDemoRole }),
  toggleGroupCollapsed: (groupId) =>
    set((s) => ({
      collapsedGroups: {
        ...s.collapsedGroups,
        [groupId]: !s.collapsedGroups[groupId],
      },
    })),
  hydratePreferences: () => {
    set({ sidebarCollapsed: readPersistedSidebarCollapsed() });
  },
  resetUiState: () => set({ ...initialUiState }),
}));
