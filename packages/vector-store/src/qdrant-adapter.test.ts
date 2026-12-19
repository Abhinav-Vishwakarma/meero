import { describe, expect, it } from 'vitest';
import { buildTenantSearchFilter } from './qdrant-adapter.js';

describe('buildTenantSearchFilter', () => {
  it('always enforces mandatory organizationId, active, and approved status filters', () => {
    const filter = buildTenantSearchFilter({
      organizationId: 'org-123',
      allowAllDepartments: true,
    });
    expect(filter.must).toEqual([
      { key: 'organizationId', match: { value: 'org-123' } },
      { key: 'isActive', match: { value: true } },
      { key: 'approvalStatus', match: { any: ['approved', 'active'] } },
    ]);
  });

  it('throws when organizationId is empty (prevents cross-tenant leak)', () => {
    expect(() =>
      buildTenantSearchFilter({
        organizationId: '   ',
      }),
    ).toThrow(/organizationId/);
  });

  it('restricts non-admin roles to org-wide or matching department chunks', () => {
    const filter = buildTenantSearchFilter({
      organizationId: 'org-123',
      allowedDepartmentId: 'dept-finance',
      allowAllDepartments: false,
    });
    expect(filter.must).toContainEqual({
      should: [
        { key: 'visibilityScope', match: { value: 'org' } },
        { key: 'departmentId', match: { value: 'dept-finance' } },
      ],
    });
  });

  it('allows historical version retrieval when includeHistorical is true', () => {
    const filter = buildTenantSearchFilter({
      organizationId: 'org-123',
      includeHistorical: true,
      allowAllDepartments: true,
    });
    expect(filter.must).toEqual([
      { key: 'organizationId', match: { value: 'org-123' } },
    ]);
  });
});
