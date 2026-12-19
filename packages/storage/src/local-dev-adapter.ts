import { mkdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ObjectStorageAdapter } from './s3-adapter.js';

/**
 * Private local filesystem adapter used ONLY when Blomp S3 is unreachable
 * in non-production local development. Always strictly scoped within baseDir
 * with path-traversal guards.
 */
export function createLocalDevStorageAdapter(baseDir: string): ObjectStorageAdapter {
  const resolvedBase = path.resolve(baseDir);

  function resolveKey(key: string): string {
    const cleaned = key.replace(/^[/\\]+/, '');
    if (cleaned.includes('..') || cleaned.includes('\0')) {
      throw new Error('Invalid storage object key.');
    }
    const target = path.resolve(resolvedBase, cleaned);
    if (!target.startsWith(resolvedBase + path.sep) && target !== resolvedBase) {
      throw new Error('Storage key escapes sandbox directory.');
    }
    return target;
  }

  return {
    async putObject(key, body) {
      const target = resolveKey(key);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, body);
    },
    async getObject(key) {
      const target = resolveKey(key);
      const buf = await readFile(target);
      return new Uint8Array(buf);
    },
    async headObject(key) {
      const target = resolveKey(key);
      const info = await stat(target);
      return { contentLength: info.size, contentType: undefined };
    },
    async deleteObject(key) {
      const target = resolveKey(key);
      await unlink(target);
    },
    async getSignedDownloadUrl(key) {
      return `local-dev://${key}`;
    },
  };
}
