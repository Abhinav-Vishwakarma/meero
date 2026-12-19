import { neon } from '@neondatabase/serverless';
import type { DbDriver } from '@meero/config';
import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema/index.js';

export interface DatabaseConfig {
  driver: DbDriver;
  url: string;
}

export function createDatabaseClient(config: DatabaseConfig) {
  if (config.driver === 'neon') {
    const sqlClient = neon(config.url);
    return {
      db: drizzleNeon(sqlClient, { schema }),
      close: async () => undefined,
    };
  }

  const pool = new pg.Pool({ connectionString: config.url });
  return {
    db: drizzlePg(pool, { schema }),
    close: () => pool.end(),
  };
}

export type MeeroDatabase = ReturnType<typeof createDatabaseClient>['db'];
