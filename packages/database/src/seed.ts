import { eq } from 'drizzle-orm';
import { createDatabaseClient } from './client.js';
import { departments, organizations, policies, policyVersions } from './schema/index.js';

const DEMO_ORG_SLUG = 'meero-demo';

async function seed() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Refusing to run demo seed in production without ALLOW_DEMO_SEED=true.');
  }

  const driver = process.env.DB_DRIVER === 'neon' ? 'neon' : 'local';
  const url =
    process.env.DATABASE_URL ?? 'postgresql://meero:meero_dev_password@localhost:5432/meero_dev';

  const { db, close } = createDatabaseClient({ driver, url });

  try {
    await db
      .insert(organizations)
      .values({
        slug: DEMO_ORG_SLUG,
        name: 'Meero Demo Organization (Fictional)',
        isDemo: true,
        status: 'active',
        settingsJson: { simulationOnly: true },
      })
      .onConflictDoNothing({ target: organizations.slug });

    const [demoOrg] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.slug, DEMO_ORG_SLUG))
      .limit(1);

    if (!demoOrg) {
      throw new Error('Failed to resolve seeded demo organization.');
    }

    await db
      .insert(departments)
      .values([
        { organizationId: demoOrg.id, name: 'Finance', slug: 'finance' },
        { organizationId: demoOrg.id, name: 'Operations', slug: 'operations' },
      ])
      .onConflictDoNothing();

    await db
      .insert(policies)
      .values([
        {
          organizationId: demoOrg.id,
          code: 'POL-EXP-001',
          title: 'Employee Expense Reimbursement (Demo)',
          category: 'expense',
          status: 'active',
        },
        {
          organizationId: demoOrg.id,
          code: 'POL-REF-001',
          title: 'Customer Refund Authorization (Demo)',
          category: 'refund',
          status: 'active',
        },
      ])
      .onConflictDoNothing();

    const demoPolicies = await db
      .select()
      .from(policies)
      .where(eq(policies.organizationId, demoOrg.id));

    for (const pol of demoPolicies) {
      await db
        .insert(policyVersions)
        .values({
          organizationId: demoOrg.id,
          policyId: pol.id,
          versionNumber: 1,
          effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
          contentMarkdown: `Fictional baseline policy ${pol.code} for the isolated Meero demo workspace.`,
          rulesJson: {
            maxAutoApproveMinor: 50000,
            currencyCode: 'USD',
            requiresReceipt: true,
          },
          authorityLevel: 100,
          publishedAt: new Date('2026-01-01T00:00:00.000Z'),
        })
        .onConflictDoNothing();
    }

    console.log(`Seeded isolated demo organization "${DEMO_ORG_SLUG}" (${demoOrg.id}).`);
  } finally {
    await close();
  }
}

seed().catch((err: unknown) => {
  console.error('Demo seed failed:', err);
  process.exit(1);
});
