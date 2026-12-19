import { createHash, timingSafeEqual } from 'node:crypto';

export function hashServiceAccountKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (trimmed.length < 16) {
    throw new Error('Service account key must be at least 16 characters.');
  }
  return createHash('sha256').update(trimmed, 'utf8').digest('hex');
}

export function verifyServiceAccountKey(rawKey: string, expectedHashHex: string): boolean {
  if (!rawKey || !expectedHashHex) {
    return false;
  }
  const actualHex = hashServiceAccountKey(rawKey);
  const actualBuf = Buffer.from(actualHex, 'hex');
  const expectedBuf = Buffer.from(expectedHashHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(actualBuf, expectedBuf);
}
