import { describe, expect, it } from 'vitest';
import {
  buildTenantObjectKey,
  sanitizeFilename,
  validateFileBuffer,
} from './file-validation.js';

describe('storage file validation', () => {
  it('sanitizes filenames and strips traversal segments', () => {
    expect(sanitizeFilename('../../etc/passwd')).toBe('passwd');
    expect(sanitizeFilename('invoice #1 (final).pdf')).toBe('invoice__1__final_.pdf');
  });

  it('builds strict tenant-scoped object keys', () => {
    expect(buildTenantObjectKey('org1', 'item1', 'ver1', 'file1')).toBe(
      'org/org1/item1/ver1/file1',
    );
    expect(() => buildTenantObjectKey('../org1', 'item1', 'ver1', 'file1')).toThrow();
  });

  it('validates PDF magic bytes and rejects spoofed MIME types', () => {
    const validPdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
    const ok = validateFileBuffer(validPdf, 'application/pdf');
    expect(ok.valid).toBe(true);

    const fakePdf = new Uint8Array([0x48, 0x65, 0x6c, 0x6c, 0x6f]);
    const bad = validateFileBuffer(fakePdf, 'application/pdf');
    expect(bad.valid).toBe(false);
  });
});
