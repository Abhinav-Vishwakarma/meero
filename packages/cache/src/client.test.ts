import { describe, expect, it } from 'vitest';
import { orgCacheKey } from './client.js';

describe('orgCacheKey', () => {
  it('namespaces keys by organization, namespace, and key', () => {
    expect(orgCacheKey('org-123', 'policies', 'active')).toBe('org:org-123:policies:active');
  });

  it('rejects empty key segments', () => {
    expect(() => orgCacheKey('', 'policies', 'active')).toThrow();
    expect(() => orgCacheKey('org-123', '  ', 'active')).toThrow();
    expect(() => orgCacheKey('org-123', 'policies', '')).toThrow();
  });
});
