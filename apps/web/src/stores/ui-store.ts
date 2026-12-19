import { create } from 'zustand';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface UiState {
  sidebarOpen: boolean;
  activityDrawerOpen: boolean;
  composerDraft: string;
  theme: ThemeMode;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  setActivityDrawerOpen: (open: boolean) => void;
  setComposerDraft: (draft: string) => void;
  setTheme: (theme: ThemeMode) => void;
  resetUiState: () => void;
}

const initialUiState = {
  sidebarOpen: true,
  activityDrawerOpen: true,
  composerDraft: '',
  theme: 'system' as ThemeMode,
};

/**
 * Strictly client-side UI state store.
 * NEVER store server data, auth tokens, evidence, or decisions here.
 * NEVER persist sensitive drafts to browser storage.
 */
export const useUiStore = create<UiState>()((set) => ({
  ...initialUiState,
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setActivityDrawerOpen: (activityDrawerOpen) => set({ activityDrawerOpen }),
  setComposerDraft: (composerDraft) => set({ composerDraft }),
  setTheme: (theme) => set({ theme }),
  resetUiState: () => set({ ...initialUiState }),
}));
