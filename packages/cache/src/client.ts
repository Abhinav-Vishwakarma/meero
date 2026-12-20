import { Redis as UpstashRedis } from '@upstash/redis';
import { Redis as IoRedis } from 'ioredis';

export interface CacheClient {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds?: number): Promise<void>;
  /** Atomically acquire a short-lived distributed lock when the key is absent. */
  setIfAbsent(key: string, value: string, ttlSeconds: number): Promise<boolean>;
  del(key: string): Promise<void>;
  ping(): Promise<string>;
  disconnect(): Promise<void>;
}

export type CacheClientConfig =
  | { driver: 'local'; redisUrl: string }
  | { driver: 'upstash'; upstashUrl: string; upstashToken: string };

/**
 * Builds a tenant-namespaced Redis key to prevent cross-tenant collisions.
 */
export function orgCacheKey(organizationId: string, namespace: string, key: string): string {
  const org = organizationId.trim();
  const ns = namespace.trim();
  const k = key.trim();
  if (!org || !ns || !k) {
    throw new Error('organizationId, namespace, and key must be non-empty.');
  }
  return `org:${org}:${ns}:${k}`;
}

export function createCacheClient(config: CacheClientConfig): CacheClient {
  if (config.driver === 'upstash') {
    const client = new UpstashRedis({
      url: config.upstashUrl,
      token: config.upstashToken,
    });
    return {
      get: async (key) => {
        const value = await client.get<string>(key);
        return value ?? null;
      },
      set: async (key, value, ttlSeconds) => {
        if (ttlSeconds !== undefined) {
          await client.set(key, value, { ex: ttlSeconds });
        } else {
          await client.set(key, value);
        }
      },
      setIfAbsent: async (key, value, ttlSeconds) => {
        const result = await client.set(key, value, { ex: ttlSeconds, nx: true });
        return result === 'OK';
      },
      del: async (key) => {
        await client.del(key);
      },
      ping: () => client.ping(),
      disconnect: async () => undefined,
    };
  }

  const client = new IoRedis(config.redisUrl, { lazyConnect: true, maxRetriesPerRequest: 2 });
  return {
    get: (key) => client.get(key),
    set: async (key, value, ttlSeconds) => {
      if (ttlSeconds !== undefined) {
        await client.set(key, value, 'EX', ttlSeconds);
      } else {
        await client.set(key, value);
      }
    },
    setIfAbsent: async (key, value, ttlSeconds) => {
      const result = await client.set(key, value, 'EX', ttlSeconds, 'NX');
      return result === 'OK';
    },
    del: async (key) => {
      await client.del(key);
    },
    ping: () => client.ping(),
    disconnect: async () => {
      client.disconnect();
    },
  };
}
