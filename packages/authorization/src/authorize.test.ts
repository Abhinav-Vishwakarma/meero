import { describe, expect, it } from 'vitest';
import { authorize } from './authorize.js';

const ORG_A = '11111111-1111-4111-8111-111111111111';
const ORG_B = '22222222-2222-4222-8222-222222222222';
const DEPT_FIN = '33333333-3333-4333-8333-333333333333';
const DEPT_OPS = '44444444-4444-4444-8444-444444444444';

describe('authorize', () => {
  it('denies cross-tenant access', () => {
    const res = authorize(
      { principalId: 'u1', organizationId: ORG_A, role: 'org_admin', scope: 'org' },
      'policy:read',
      { organizationId: ORG_B, isDemoOrg: false },
    );
    expect(res).toEqual({ allowed: false, reasonCode: 'TENANT_MISMATCH' });
  });

  it('isolates Demo Superuser strictly to demo orgs', () => {
    const denied = authorize(
      { principalId: 'demo1', organizationId: ORG_A, role: 'demo_superuser', scope: 'org' },
      'policy:read',
      { organizationId: ORG_A, isDemoOrg: false },
    );
    expect(denied).toEqual({ allowed: false, reasonCode: 'DEMO_ISOLATION_DENIED' });

    const allowed = authorize(
      { principalId: 'demo1', organizationId: ORG_A, role: 'demo_superuser', scope: 'org' },
      'policy:read',
      { organizationId: ORG_A, isDemoOrg: true },
    );
    expect(allowed).toEqual({ allowed: true });
  });

  it('enforces separation of duties (no self-approval)', () => {
    const res = authorize(
      { principalId: 'u1', organizationId: ORG_A, role: 'dept_manager', scope: 'department', departmentId: DEPT_FIN },
      'exception:approve',
      { organizationId: ORG_A, isDemoOrg: false, departmentId: DEPT_FIN, requesterId: 'u1' },
    );
    expect(res).toEqual({ allowed: false, reasonCode: 'SELF_APPROVAL_DENIED' });
  });

  it('enforces department scope', () => {
    const res = authorize(
      { principalId: 'u1', organizationId: ORG_A, role: 'dept_manager', scope: 'department', departmentId: DEPT_FIN },
      'request:review',
      { organizationId: ORG_A, isDemoOrg: false, departmentId: DEPT_OPS, requesterId: 'u2' },
    );
    expect(res).toEqual({ allowed: false, reasonCode: 'FORBIDDEN' });
  });

  it('enforces exact integer minor-unit approval limits and currency', () => {
    const actor = {
      principalId: 'u1',
      organizationId: ORG_A,
      role: 'reviewer' as const,
      scope: 'org' as const,
      approvalLimitMinor: 50000n,
      currencyCode: 'USD',
    };
    expect(
      authorize(actor, 'request:review', {
        organizationId: ORG_A,
        isDemoOrg: false,
        requesterId: 'u2',
        amountMinor: 50000n,
        currencyCode: 'USD',
      }),
    ).toEqual({ allowed: true });

    expect(
      authorize(actor, 'request:review', {
        organizationId: ORG_A,
        isDemoOrg: false,
        requesterId: 'u2',
        amountMinor: 50001n,
        currencyCode: 'USD',
      }),
    ).toEqual({ allowed: false, reasonCode: 'APPROVAL_LIMIT_EXCEEDED' });
  });

  it('honors active delegations and rejects expired ones', () => {
    const now = new Date('2026-06-15T00:00:00.000Z');
    const baseActor = {
      principalId: 'emp1',
      organizationId: ORG_A,
      role: 'employee' as const,
      scope: 'org' as const,
    };

    expect(
      authorize(
        {
          ...baseActor,
          delegations: [
            {
              permissions: ['request:review'],
              startsAt: new Date('2026-06-01T00:00:00.000Z'),
              expiresAt: new Date('2026-06-30T00:00:00.000Z'),
            },
          ],
        },
        'request:review',
        { organizationId: ORG_A, isDemoOrg: false, requesterId: 'emp2', now },
      ),
    ).toEqual({ allowed: true });

    expect(
      authorize(
        {
          ...baseActor,
          delegations: [
            {
              permissions: ['request:review'],
              startsAt: new Date('2026-05-01T00:00:00.000Z'),
              expiresAt: new Date('2026-06-01T00:00:00.000Z'),
            },
          ],
        },
        'request:review',
        { organizationId: ORG_A, isDemoOrg: false, requesterId: 'emp2', now },
      ),
    ).toEqual({ allowed: false, reasonCode: 'FORBIDDEN' });
  });

  it('enforces explicit tool allowlist for service accounts', () => {
    const res = authorize(
      {
        principalId: 'agent1',
        organizationId: ORG_A,
        role: 'service_account',
        scope: 'org',
        allowedTools: ['evidence:read'],
      },
      'evidence:verify',
      { organizationId: ORG_A, isDemoOrg: false, toolName: 'policy:delete' },
    );
    expect(res).toEqual({ allowed: false, reasonCode: 'TOOL_NOT_ALLOWED' });
  });
});
