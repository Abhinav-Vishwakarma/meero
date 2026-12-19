import { describe, expect, it } from 'vitest';
import { requireOrganizationId } from './repositories/tenant-scope.js';

describe('requireOrganizationId', () => {
  it('returns trimmed organization ID when valid', () => {
    expect(requireOrganizationId('  org-123  ')).toBe('org-123');
  });

  it('rejects empty or whitespace-only organization IDs', () => {
    expect(() => requireOrganizationId('')).toThrow();
    expect(() => requireOrganizationId('   ')).toThrow();
  });
});
