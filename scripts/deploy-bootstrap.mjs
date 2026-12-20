import { execSync } from 'node:child_process';

function run(cmd, label) {
  console.log(`[meero:bootstrap] ${label}...`);
  execSync(cmd, { stdio: 'inherit' });
}

function main() {
  console.log('[meero:bootstrap] Starting deployment bootstrap...');

  // 1. Verify module boundaries (fast, zero network/DB required)
  run('node scripts/check-boundaries.mjs', 'Checking monorepo module boundaries');

  // 2. Build shared core packages needed by database migrations & web app
  run('pnpm --filter @meero/config... build', 'Building @meero/config');
  run('pnpm --filter @meero/contracts... build', 'Building @meero/contracts');
  run('pnpm --filter @meero/database... build', 'Building @meero/database');

  // 3. Apply committed Drizzle migrations when DATABASE_URL is configured
  const hasDatabaseUrl = Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
  const skipMigrations = process.env.SKIP_DB_MIGRATE === 'true';

  if (!hasDatabaseUrl) {
    console.warn(
      '[meero:bootstrap] DATABASE_URL is not set — skipping database migrations. Set DATABASE_URL in Amplify/Railway env vars to enable automatic migrations.',
    );
  } else if (skipMigrations) {
    console.log('[meero:bootstrap] SKIP_DB_MIGRATE=true — skipping database migrations.');
  } else {
    // Note: Committed migrations are applied safely via db:migrate.
    // (db:generate should only be run locally and committed to git.)
    run('pnpm run db:migrate', 'Running database migrations (Neon/PostgreSQL)');

    if (process.env.RUN_DB_SEED === 'true') {
      run('pnpm run db:seed', 'Running idempotent database seed');
    }
  }

  console.log('[meero:bootstrap] Bootstrap complete.');
}

main();
