import type { RateLimiter } from '../types.js';

export class InMemoryRateLimiter implements RateLimiter {
  private readonly buckets = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly maxRequests = 120,
    private readonly windowMs = 60_000,
  ) {}

  async check(key: string): Promise<{ allowed: boolean }> {
    const now = Date.now();
    const entry = this.buckets.get(key);
    if (!entry || now >= entry.resetAt) {
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      return { allowed: true };
    }
    if (entry.count >= this.maxRequests) {
      return { allowed: false };
    }
    entry.count += 1;
    return { allowed: true };
  }
}
