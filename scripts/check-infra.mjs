import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { URL } from 'node:url';

// Load root .env without external dependencies (never prints secret values)
function loadDotEnv() {
  const envPath = resolve(process.cwd(), '.env');
  if (!existsSync(envPath)) {
    console.warn('[check-infra] No root .env file found.');
    return;
  }
  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function safeHost(rawUrl) {
  if (!rawUrl) return 'not-set';
  try {
    return new URL(rawUrl).host;
  } catch {
    return 'invalid-url';
  }
}

async function checkPostgres() {
  const driver = process.env.DB_DRIVER || 'local';
  const url = process.env.DATABASE_URL;
  console.log(`\n[1/4] PostgreSQL (driver=${driver}, host=${safeHost(url)})`);
  if (!url) {
    console.log('  STATUS: SKIPPED (DATABASE_URL not set)');
    return;
  }
  try {
    const { createDatabaseClient, sql } = await import('../packages/database/dist/index.js');
    const { db, close } = createDatabaseClient({ driver: driver === 'neon' ? 'neon' : 'local', url });
    const info = await db.execute(
      sql`SELECT current_database() AS db_name, current_schema() AS schema_name, (SELECT count(*)::int FROM information_schema.tables WHERE table_schema = 'public') AS table_count`,
    );
    const row = info.rows?.[0] ?? info[0] ?? {};
    console.log(`  STATUS: OK — db=${row.db_name ?? '?'}, schema=${row.schema_name ?? '?'}, public_tables=${row.table_count ?? '?'}`);
    if (Number(row.table_count) === 0) {
      console.log('  HINT: 0 tables found! Run: pnpm run db:migrate');
    }
    await close();
  } catch (err) {
    console.log(`  STATUS: FAILED — ${err instanceof Error ? err.message : String(err)}`);
  }
}

async function checkUpstashOrRedis() {
  const driver = process.env.CACHE_DRIVER || 'local';
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const redisUrl = process.env.REDIS_URL;

  console.log(`\n[2/4] Cache / Redis (CACHE_DRIVER=${driver})`);
  console.log(`  REDIS_URL host: ${safeHost(redisUrl)}`);
  console.log(`  UPSTASH_REDIS_REST_URL host: ${safeHost(upstashUrl)}`);

  if (upstashUrl && upstashToken) {
    try {
      const res = await fetch(`${upstashUrl.replace(/\/$/, '')}/ping`, {
        headers: { Authorization: `Bearer ${upstashToken}` },
      });
      const body = await res.text();
      console.log(`  Upstash REST PING: HTTP ${res.status} — ${body.slice(0, 80)}`);
    } catch (err) {
      console.log(`  Upstash REST PING: FAILED — ${err instanceof Error ? err.message : String(err)}`);
    }
  } else {
    console.log('  Upstash REST PING: SKIPPED (URL or token not set)');
  }

  if (driver === 'local' && redisUrl) {
    try {
      const { createCacheClient } = await import('../packages/cache/dist/index.js');
      const client = createCacheClient({ driver: 'local', redisUrl });
      const ok = await client.ping();
      console.log(`  Local Redis PING: ${ok ? 'OK' : 'DEGRADED'}`);
      await client.disconnect();
    } catch (err) {
      console.log(`  Local Redis PING: FAILED — ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}

async function checkQdrant() {
  const enabled = process.env.ENABLE_QDRANT === 'true';
  const url = process.env.QDRANT_URL;
  const apiKey = process.env.QDRANT_API_KEY;
  console.log(`\n[3/4] Qdrant (ENABLE_QDRANT=${enabled}, host=${safeHost(url)})`);
  if (!url) {
    console.log('  STATUS: SKIPPED (QDRANT_URL not set)');
    return;
  }
  try {
    const res = await fetch(`${url.replace(/\/$/, '')}/collections`, {
      headers: apiKey ? { 'api-key': apiKey } : {},
    });
    const text = await res.text();
    console.log(`  HTTP ${res.status}: ${text.slice(0, 200)}`);
  } catch (err) {
    console.log(`  STATUS: FAILED — ${err instanceof Error ? err.message : String(err)}`);
  }
}

function checkSummary() {
  console.log('\n[4/4] Quick Env Check (no secrets printed)');
  const keys = [
    'DB_DRIVER',
    'CACHE_DRIVER',
    'ENABLE_QDRANT',
    'ENABLE_EMBEDDINGS',
    'ENABLE_DECISIONS_API',
    'GOOGLE_GENERATIVE_AI_API_KEY',
    'GROQ_API_KEY',
    'BLOMP_BUCKET',
  ];
  for (const k of keys) {
    const v = process.env[k];
    if (k.includes('KEY') || k.includes('TOKEN')) {
      console.log(`  ${k}: ${v ? 'SET' : 'NOT SET'}`);
    } else {
      console.log(`  ${k}: ${v ?? 'not-set'}`);
    }
  }
}

async function main() {
  loadDotEnv();
  await checkPostgres();
  await checkUpstashOrRedis();
  await checkQdrant();
  checkSummary();
}

main();
