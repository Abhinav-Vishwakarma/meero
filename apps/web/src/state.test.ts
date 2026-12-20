import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { filterNavItems, getVisibleNavItems } from './lib/navigation-registry.js';
import { clearTenantQueryCache, queryKeys } from './lib/query-keys.js';
import { mergeExecutionEvents, parseSseEventData } from './lib/sse-client.js';
import { filterSlashCommands, SLASH_COMMANDS } from './lib/slash-commands.js';
import { useUiStore } from './stores/ui-store.js';

describe('apps/web state & SSE client', () => {
  it('scopes query keys by organizationId and clears cache on org switch/logout', () => {
    expect(queryKeys.decisions.all('org-a')).toEqual(['org', 'org-a', 'decisions']);
    expect(queryKeys.decisions.detail('org-a', 'dec-1')).toEqual([
      'org',
      'org-a',
      'decisions',
      'detail',
      'dec-1',
    ]);

    const qc = new QueryClient();
    qc.setQueryData(queryKeys.decisions.all('org-a'), [{ id: 'dec-1' }]);
    expect(qc.getQueryData(queryKeys.decisions.all('org-a'))).toHaveLength(1);
    clearTenantQueryCache(qc);
    expect(qc.getQueryData(queryKeys.decisions.all('org-a'))).toBeUndefined();
  });

  it('manages strictly UI state in Zustand and resets cleanly', () => {
    useUiStore.getState().setComposerDraft('draft text');
    useUiStore.getState().setSidebarOpen(false);
    expect(useUiStore.getState().composerDraft).toBe('draft text');
    expect(useUiStore.getState().sidebarOpen).toBe(false);

    useUiStore.getState().resetUiState();
    expect(useUiStore.getState().composerDraft).toBe('');
    expect(useUiStore.getState().sidebarOpen).toBe(true);
  });

  it('parses valid SSE events and deduplicates by monotonic sequenceNo', () => {
    const raw = JSON.stringify({
      eventId: '11111111-1111-4111-8111-111111111111',
      runId: '22222222-2222-4222-8222-222222222222',
      sequenceNo: 1,
      eventType: 'run.started',
      timestamp: '2026-12-19T03:00:00.000Z',
      status: 'in_progress',
      message: 'Started.',
    });
    const ev1 = parseSseEventData(raw);
    expect(ev1).not.toBeNull();
    if (!ev1) return;

    const merged = mergeExecutionEvents([], ev1);
    expect(merged).toHaveLength(1);

    // Duplicate sequenceNo must be ignored
    const deduped = mergeExecutionEvents(merged, ev1);
    expect(deduped).toHaveLength(1);

    // Invalid payload rejected
    expect(parseSseEventData('{"bad":true}')).toBeNull();
  });

  it('filters navigation items by role and command-palette query', () => {
    const auditorItems = getVisibleNavItems('auditor');
    expect(auditorItems.some((i) => i.id === 'assistant')).toBe(false);
    expect(auditorItems.some((i) => i.id === 'conversations')).toBe(true);
    expect(auditorItems.some((i) => i.id === 'docs')).toBe(true);

    const empItems = getVisibleNavItems('employee');
    expect(empItems.some((i) => i.id === 'assistant')).toBe(true);
    expect(empItems.some((i) => i.id === 'evidence')).toBe(true);

    const matches = filterNavItems(empItems, 'receipts');
    expect(matches.map((m) => m.id)).toEqual(['evidence']);
  });

  it('toggles sidebar collapsed mode, groups, and command palette state', () => {
    useUiStore.getState().resetUiState();
    useUiStore.getState().toggleSidebarCollapsed();
    expect(useUiStore.getState().sidebarCollapsed).toBe(true);

    useUiStore.getState().toggleGroupCollapsed('workspace');
    expect(useUiStore.getState().collapsedGroups.workspace).toBe(true);

    useUiStore.getState().setCommandPaletteOpen(true);
    expect(useUiStore.getState().commandPaletteOpen).toBe(true);

    useUiStore.getState().resetUiState();
    expect(useUiStore.getState().sidebarCollapsed).toBe(false);
    expect(useUiStore.getState().commandPaletteOpen).toBe(false);
  });

  it('registers all 16 slash commands and excludes disabled demo/simulation nav links', () => {
    expect(SLASH_COMMANDS).toHaveLength(16);
    const adminCmds = filterSlashCommands('/policy', ['policy:read', 'policy:create']);
    expect(adminCmds.map((c) => c.id)).toEqual(
      expect.arrayContaining(['policy', 'policy-create', 'policy-edit']),
    );

    const readOnlyCmds = filterSlashCommands('/policy', ['policy:read']);
    expect(readOnlyCmds.some((c) => c.id === 'policy-create')).toBe(false);

    const allNav = getVisibleNavItems('org_admin');
    expect(allNav.some((i) => i.href === '/demo')).toBe(false);
    expect(allNav.some((i) => i.href === '/simulations')).toBe(false);
    expect(allNav.some((i) => i.href === '/organization')).toBe(true);
    expect(allNav.some((i) => i.href === '/activity')).toBe(true);
  });
});
