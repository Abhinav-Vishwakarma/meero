import { describe, expect, it } from 'vitest';
import { AuthenticationError, verifyClerkSessionToken } from './clerk-verifier.js';
import { hashServiceAccountKey, verifyServiceAccountKey } from './service-account.js';

describe('identity', () => {
  it('hashes and verifies service account keys using constant-time comparison', () => {
    const rawKey = 'meero_sa_test_key_0123456789abcdef';
    const hash = hashServiceAccountKey(rawKey);
    expect(hash).toHaveLength(64);
    expect(verifyServiceAccountKey(rawKey, hash)).toBe(true);
    expect(verifyServiceAccountKey('meero_sa_wrong_key_0123456789abcdef', hash)).toBe(false);
  });

  it('rejects empty Clerk tokens with AuthenticationError', async () => {
    await expect(
      verifyClerkSessionToken('   ', {
        secretKey: 'sk_test_dummy',
        issuer: 'https://example.clerk.accounts.dev',
      }),
    ).rejects.toBeInstanceOf(AuthenticationError);
  });
});
