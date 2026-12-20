import { and, eq, inArray, policies, policyVersions, type MeeroDatabase } from '@meero/database';

export interface ApplicablePolicyVersion {
  policy: typeof policies.$inferSelect;
  version: typeof policyVersions.$inferSelect;
}

/**
 * The sole authority for current-policy selection. Vector metadata is never authoritative.
 */
export async function resolveApplicablePolicyVersions(
  db: MeeroDatabase,
  organizationId: string,
  departmentId?: string,
  now = new Date(),
): Promise<ApplicablePolicyVersion[]> {
  const rows = await db
    .select()
    .from(policies)
    .where(and(eq(policies.organizationId, organizationId), eq(policies.status, 'active')));

  const activeIds = rows
    .map((policy) => policy.activeVersionId)
    .filter((id): id is string => Boolean(id));
  if (activeIds.length === 0) return [];

  const versions = await db
    .select()
    .from(policyVersions)
    .where(and(eq(policyVersions.organizationId, organizationId), inArray(policyVersions.id, activeIds)));

  return rows.flatMap((policy) => {
    const version = versions.find((candidate) => candidate.id === policy.activeVersionId);
    if (!version || !version.publishedAt) return [];
    if (version.effectiveFrom > now) return [];
    if (version.effectiveTo && version.effectiveTo <= now) return [];
    if (policy.departmentId && policy.departmentId !== departmentId) return [];
    return [{ policy, version }];
  });
}
