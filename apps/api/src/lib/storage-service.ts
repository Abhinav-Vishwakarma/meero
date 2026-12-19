import type { Logger } from '@meero/observability';
import type { ObjectStorageAdapter } from '@meero/storage';

export interface ManagedStorageService {
  putObject(
    key: string,
    body: Uint8Array,
    contentType: string,
  ): Promise<{ storageDriver: 'blomp' | 'local-dev' }>;
  getObject(key: string, preferredDriver?: string): Promise<Uint8Array>;
  deleteObject(key: string, preferredDriver?: string): Promise<void>;
}

/**
 * Primary storage is always Blomp S3 (path-style).
 * Falls back to private local-dev disk storage ONLY in non-production when
 * configured and Blomp is unreachable, recording storageDriver='local-dev' explicitly.
 */
export function createManagedStorageService(options: {
  primary: ObjectStorageAdapter;
  localDevFallback?: ObjectStorageAdapter;
  logger: Logger;
  allowLocalFallback: boolean;
}): ManagedStorageService {
  return {
    async putObject(key, body, contentType) {
      try {
        await options.primary.putObject(key, body, contentType);
        return { storageDriver: 'blomp' };
      } catch (err: unknown) {
        if (options.allowLocalFallback && options.localDevFallback) {
          options.logger.warn(
            { errName: err instanceof Error ? err.name : 'UnknownError', key },
            'Blomp S3 upload unavailable in non-production; using private local-dev storage fallback',
          );
          await options.localDevFallback.putObject(key, body, contentType);
          return { storageDriver: 'local-dev' };
        }
        throw err;
      }
    },

    async getObject(key, preferredDriver) {
      if (preferredDriver === 'local-dev' && options.localDevFallback) {
        return options.localDevFallback.getObject(key);
      }
      try {
        return await options.primary.getObject(key);
      } catch (err: unknown) {
        if (options.allowLocalFallback && options.localDevFallback) {
          return options.localDevFallback.getObject(key);
        }
        throw err;
      }
    },

    async deleteObject(key, preferredDriver) {
      if (preferredDriver === 'local-dev' && options.localDevFallback) {
        await options.localDevFallback.deleteObject(key);
        return;
      }
      await options.primary.deleteObject(key);
    },
  };
}
