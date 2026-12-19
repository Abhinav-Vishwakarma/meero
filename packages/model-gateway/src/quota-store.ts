import type { ModelQuotaConfig } from '@meero/contracts';

export interface QuotaRemaining {
  rpm: number;
  rpd: number;
  tpm: number;
  tpd: number;
  retryAfterUntilMs: number | undefined;
}

export interface QuotaStore {
  tryAcquire(
    modelId: string,
    quotas: ModelQuotaConfig,
    estimatedTokens: number,
    nowMs?: number,
  ): Promise<boolean>;
  recordTokens(modelId: string, tokens: number, nowMs?: number): Promise<void>;
  setRetryAfter(modelId: string, retryAfterMs: number, nowMs?: number): Promise<void>;
  getRemaining(modelId: string, quotas: ModelQuotaConfig, nowMs?: number): Promise<QuotaRemaining>;
}

/**
 * Minimal Redis-like interface matching @meero/cache CacheClient without adding tight coupling.
 */
export interface DistributedKvClient {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds?: number): Promise<void>;
}

function minuteBucket(nowMs: number): number {
  return Math.floor(nowMs / 60_000);
}

function dayBucket(nowMs: number): number {
  return Math.floor(nowMs / 86_400_000);
}

export class InMemoryQuotaStore implements QuotaStore {
  private readonly counters = new Map<string, number>();
  private readonly retryAfter = new Map<string, number>();

  private key(modelId: string, metric: string, bucket: number): string {
    return `meero:quota:${modelId}:${metric}:${bucket}`;
  }

  async tryAcquire(
    modelId: string,
    quotas: ModelQuotaConfig,
    estimatedTokens: number,
    nowMs = Date.now(),
  ): Promise<boolean> {
    const cooldown = this.retryAfter.get(modelId);
    if (cooldown !== undefined && cooldown > nowMs) {
      return false;
    }

    const m = minuteBucket(nowMs);
    const d = dayBucket(nowMs);
    const rpmKey = this.key(modelId, 'rpm', m);
    const rpdKey = this.key(modelId, 'rpd', d);
    const tpmKey = this.key(modelId, 'tpm', m);
    const tpdKey = this.key(modelId, 'tpd', d);

    const curRpm = this.counters.get(rpmKey) ?? 0;
    const curRpd = this.counters.get(rpdKey) ?? 0;
    const curTpm = this.counters.get(tpmKey) ?? 0;
    const curTpd = this.counters.get(tpdKey) ?? 0;

    if (
      curRpm + 1 > quotas.rpm ||
      curRpd + 1 > quotas.rpd ||
      curTpm + estimatedTokens > quotas.tpm ||
      curTpd + estimatedTokens > quotas.tpd
    ) {
      return false;
    }

    this.counters.set(rpmKey, curRpm + 1);
    this.counters.set(rpdKey, curRpd + 1);
    return true;
  }

  async recordTokens(modelId: string, tokens: number, nowMs = Date.now()): Promise<void> {
    const safe = Math.max(0, Math.round(tokens));
    const tpmKey = this.key(modelId, 'tpm', minuteBucket(nowMs));
    const tpdKey = this.key(modelId, 'tpd', dayBucket(nowMs));
    this.counters.set(tpmKey, (this.counters.get(tpmKey) ?? 0) + safe);
    this.counters.set(tpdKey, (this.counters.get(tpdKey) ?? 0) + safe);
  }

  async setRetryAfter(modelId: string, retryAfterMs: number, nowMs = Date.now()): Promise<void> {
    this.retryAfter.set(modelId, nowMs + Math.max(0, retryAfterMs));
  }

  async getRemaining(
    modelId: string,
    quotas: ModelQuotaConfig,
    nowMs = Date.now(),
  ): Promise<QuotaRemaining> {
    const m = minuteBucket(nowMs);
    const d = dayBucket(nowMs);
    return {
      rpm: Math.max(0, quotas.rpm - (this.counters.get(this.key(modelId, 'rpm', m)) ?? 0)),
      rpd: Math.max(0, quotas.rpd - (this.counters.get(this.key(modelId, 'rpd', d)) ?? 0)),
      tpm: Math.max(0, quotas.tpm - (this.counters.get(this.key(modelId, 'tpm', m)) ?? 0)),
      tpd: Math.max(0, quotas.tpd - (this.counters.get(this.key(modelId, 'tpd', d)) ?? 0)),
      retryAfterUntilMs: this.retryAfter.get(modelId),
    };
  }
}

export function createRedisQuotaStore(kv: DistributedKvClient): QuotaStore {
  const readNum = async (key: string): Promise<number> => {
    const raw = await kv.get(key);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  };

  const k = (modelId: string, metric: string, bucket: number) =>
    `meero:quota:${modelId}:${metric}:${bucket}`;
  const retryKey = (modelId: string) => `meero:quota:${modelId}:retry_after`;

  return {
    async tryAcquire(modelId, quotas, estimatedTokens, nowMs = Date.now()) {
      const cooldown = await readNum(retryKey(modelId));
      if (cooldown > nowMs) return false;

      const m = minuteBucket(nowMs);
      const d = dayBucket(nowMs);
      const [rpm, rpd, tpm, tpd] = await Promise.all([
        readNum(k(modelId, 'rpm', m)),
        readNum(k(modelId, 'rpd', d)),
        readNum(k(modelId, 'tpm', m)),
        readNum(k(modelId, 'tpd', d)),
      ]);

      if (
        rpm + 1 > quotas.rpm ||
        rpd + 1 > quotas.rpd ||
        tpm + estimatedTokens > quotas.tpm ||
        tpd + estimatedTokens > quotas.tpd
      ) {
        return false;
      }

      await Promise.all([
        kv.set(k(modelId, 'rpm', m), String(rpm + 1), 120),
        kv.set(k(modelId, 'rpd', d), String(rpd + 1), 90_000),
      ]);
      return true;
    },

    async recordTokens(modelId, tokens, nowMs = Date.now()) {
      const safe = Math.max(0, Math.round(tokens));
      const m = minuteBucket(nowMs);
      const d = dayBucket(nowMs);
      const [tpm, tpd] = await Promise.all([
        readNum(k(modelId, 'tpm', m)),
        readNum(k(modelId, 'tpd', d)),
      ]);
      await Promise.all([
        kv.set(k(modelId, 'tpm', m), String(tpm + safe), 120),
        kv.set(k(modelId, 'tpd', d), String(tpd + safe), 90_000),
      ]);
    },

    async setRetryAfter(modelId, retryAfterMs, nowMs = Date.now()) {
      const until = nowMs + Math.max(0, retryAfterMs);
      const ttl = Math.max(1, Math.ceil(retryAfterMs / 1000) + 5);
      await kv.set(retryKey(modelId), String(until), ttl);
    },

    async getRemaining(modelId, quotas, nowMs = Date.now()) {
      const m = minuteBucket(nowMs);
      const d = dayBucket(nowMs);
      const [rpm, rpd, tpm, tpd, retry] = await Promise.all([
        readNum(k(modelId, 'rpm', m)),
        readNum(k(modelId, 'rpd', d)),
        readNum(k(modelId, 'tpm', m)),
        readNum(k(modelId, 'tpd', d)),
        readNum(retryKey(modelId)),
      ]);
      return {
        rpm: Math.max(0, quotas.rpm - rpm),
        rpd: Math.max(0, quotas.rpd - rpd),
        tpm: Math.max(0, quotas.tpm - tpm),
        tpd: Math.max(0, quotas.tpd - tpd),
        retryAfterUntilMs: retry > nowMs ? retry : undefined,
      };
    },
  };
}
