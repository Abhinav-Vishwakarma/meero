import { createHash } from 'node:crypto';

export const DEFAULT_MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
]);

export function sanitizeFilename(rawName: string): string {
  const base = rawName.split(/[/\\]/).pop() ?? 'evidence';
  const cleaned = base
    .replace(/\.\./g, '')
    .replace(/[^A-Za-z0-9._-]/g, '_')
    .slice(0, 120);
  return cleaned.length > 0 ? cleaned : 'evidence';
}

export function buildTenantObjectKey(
  organizationId: string,
  evidenceItemId: string,
  versionId: string,
  fileUuid: string,
): string {
  const segments = [organizationId, evidenceItemId, versionId, fileUuid].map((s) => s.trim());
  for (const seg of segments) {
    if (!seg || seg.includes('/') || seg.includes('\\') || seg.includes('..') || seg.includes('\0')) {
      throw new Error('Invalid segment for tenant-scoped object key.');
    }
  }
  return `org/${segments.join('/')}`;
}

export function computeSha256Hex(buffer: Uint8Array): string {
  return createHash('sha256').update(buffer).digest('hex');
}

export function detectMimeFromMagicBytes(buffer: Uint8Array): string | null {
  if (buffer.length >= 4) {
    // PDF: %PDF
    if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46) {
      return 'application/pdf';
    }
    // ZIP/DOCX: PK\x03\x04
    if (buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04) {
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    }
    // PNG: 89 50 4E 47
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
      return 'image/png';
    }
  }
  if (buffer.length >= 3) {
    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return 'image/jpeg';
    }
  }
  if (buffer.length >= 12) {
    // WEBP: RIFF....WEBP
    if (
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50
    ) {
      return 'image/webp';
    }
  }
  return null;
}

export function validateFileBuffer(
  buffer: Uint8Array,
  declaredMimeType: string,
  maxBytes = DEFAULT_MAX_FILE_BYTES,
): { valid: true; verifiedMimeType: string; sha256Hash: string } | { valid: false; reason: string } {
  if (buffer.byteLength === 0) {
    return { valid: false, reason: 'File is empty.' };
  }
  if (buffer.byteLength > maxBytes) {
    return { valid: false, reason: `File exceeds maximum allowed size of ${maxBytes} bytes.` };
  }
  if (!ALLOWED_MIME_TYPES.has(declaredMimeType)) {
    return { valid: false, reason: `Unsupported MIME type: ${declaredMimeType}` };
  }

  const detected = detectMimeFromMagicBytes(buffer);
  const isBinaryDeclared =
    declaredMimeType === 'application/pdf' ||
    declaredMimeType ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    declaredMimeType.startsWith('image/');

  if (isBinaryDeclared && detected !== declaredMimeType) {
    return {
      valid: false,
      reason: `File magic bytes do not match declared MIME type (${declaredMimeType}).`,
    };
  }

  return {
    valid: true,
    verifiedMimeType: detected ?? declaredMimeType,
    sha256Hash: computeSha256Hex(buffer),
  };
}
