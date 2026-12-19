import { and, eq } from 'drizzle-orm';
import type { MeeroDatabase } from '../client.js';
import { memberships, organizations, policies } from '../schema/index.js';

export function requireOrganizationId(organizationId: string): string {
  const trimmed = organizationId.trim();
  if (!trimmed) {
    throw new Error('organizationId is required for tenant-scoped queries.');
  }
  return trimmed;
}

export async function findOrganizationById(db: MeeroDatabase, organizationId: string) {
  const orgId = requireOrganizationId(organizationId);
  const rows = await db
    .select()
    .from(organizations)
    .where(eq(organizations.id, orgId))
    .limit(1);
  return rows[0] ?? null;
}

export async function findActiveMembership(
  db: MeeroDatabase,
  organizationId: string,
  userId: string,
) {
  const orgId = requireOrganizationId(organizationId);
  const rows = await db
    .select()
    .from(memberships)
    .where(
      and(
        eq(memberships.organizationId, orgId),
        eq(memberships.userId, userId),
        eq(memberships.status, 'active'),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function listActivePoliciesForOrg(db: MeeroDatabase, organizationId: string) {
  const orgId = requireOrganizationId(organizationId);
  return db
    .select()
    .from(policies)
    .where(and(eq(policies.organizationId, orgId), eq(policies.status, 'active')));
}
