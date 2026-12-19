import { z } from 'zod';

export const RoleKeySchema = z.enum([
  'platform_super_admin',
  'org_owner',
  'org_admin',
  'dept_manager',
  'policy_manager',
  'reviewer',
  'employee',
  'auditor',
  'developer',
  'service_account',
  'demo_superuser',
]);

export const PermissionSchema = z.enum([
  'policy:read',
  'policy:create',
  'policy:update',
  'policy:publish',
  'policy:retire',
  'request:create',
  'request:read',
  'request:review',
  'decision:override',
  'evidence:upload',
  'evidence:read',
  'evidence:verify',
  'exception:create',
  'exception:approve',
  'audit:read',
  'organization:manage',
  'integration:manage',
  'agent:manage',
  'simulation:execute',
]);

export const PermissionScopeSchema = z.enum([
  'org',
  'department',
  'resource',
  'own',
]);

export type RoleKey = z.infer<typeof RoleKeySchema>;
export type Permission = z.infer<typeof PermissionSchema>;
export type PermissionScope = z.infer<typeof PermissionScopeSchema>;
