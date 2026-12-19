import type { CircuitState } from '@meero/contracts';

interface BreakerEntry {
  state: CircuitState;
  consecutiveFailures: number;
  openedAtMs: number | undefined;
}

export class CircuitBreakerRegistry {
  private readonly entries = new Map<string, BreakerEntry>();

  constructor(
    private readonly failureThreshold = 3,
    private readonly cooldownMs = 30_000,
  ) {}

  getState(modelId: string, nowMs = Date.now()): CircuitState {
    const entry = this.entries.get(modelId);
    if (!entry) return 'closed';
    if (entry.state === 'open' && entry.openedAtMs !== undefined) {
      if (nowMs - entry.openedAtMs >= this.cooldownMs) {
        entry.state = 'half_open';
      }
    }
    return entry.state;
  }

  canExecute(modelId: string, nowMs = Date.now()): boolean {
    const state = this.getState(modelId, nowMs);
    return state !== 'open';
  }

  recordSuccess(modelId: string): void {
    this.entries.set(modelId, {
      state: 'closed',
      consecutiveFailures: 0,
      openedAtMs: undefined,
    });
  }

  recordFailure(modelId: string, nowMs = Date.now()): void {
    const current = this.entries.get(modelId) ?? {
      state: 'closed' as CircuitState,
      consecutiveFailures: 0,
      openedAtMs: undefined,
    };
    const nextFailures = current.consecutiveFailures + 1;
    if (current.state === 'half_open' || nextFailures >= this.failureThreshold) {
      this.entries.set(modelId, {
        state: 'open',
        consecutiveFailures: nextFailures,
        openedAtMs: nowMs,
      });
    } else {
      this.entries.set(modelId, {
        state: 'closed',
        consecutiveFailures: nextFailures,
        openedAtMs: undefined,
      });
    }
  }
}
