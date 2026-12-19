import type { Permission, RoleKey } from '@meero/contracts';

export type NavGroupId = 'workspace' | 'governance' | 'observability' | 'resources';

export interface NavItem {
  id: string;
  label: string;
  href: string;
  icon:
    | 'message'
    | 'history'
    | 'file'
    | 'shield'
    | 'sparkles'
    | 'book'
    | 'home'
    | 'plus';
  group: NavGroupId;
  requiredPermission?: Permission;
  allowedRoles?: readonly RoleKey[];
  keywords: readonly string[];
}

export interface NavGroupMeta {
  id: NavGroupId;
  label: string;
}

export const NAV_GROUPS: readonly NavGroupMeta[] = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'governance', label: 'Governance' },
  { id: 'resources', label: 'Resources' },
];

/**
 * Centralized, permission-aware navigation registry matching docs/design/ROLE_NAVIGATION.md.
 * Contains ONLY currently implemented, working routes (zero dead links).
 * Backend RBAC remains strictly authoritative.
 */
export const NAVIGATION_REGISTRY: readonly NavItem[] = [
  {
    id: 'assistant',
    label: 'Assistant',
    href: '/assistant',
    icon: 'message',
    group: 'workspace',
    requiredPermission: 'request:create',
    keywords: ['chat', 'ai', 'ask', 'request', 'new'],
  },
  {
    id: 'conversations',
    label: 'Conversations',
    href: '/conversations',
    icon: 'history',
    group: 'workspace',
    requiredPermission: 'request:read',
    keywords: ['threads', 'history', 'recent', 'past'],
  },
  {
    id: 'requests',
    label: 'My Requests',
    href: '/requests',
    icon: 'file',
    group: 'workspace',
    requiredPermission: 'request:read',
    keywords: ['submissions', 'decisions', 'status'],
  },
  {
    id: 'evidence',
    label: 'My Evidence',
    href: '/evidence',
    icon: 'shield',
    group: 'workspace',
    requiredPermission: 'evidence:read',
    keywords: ['uploads', 'receipts', 'documents', 'invoices'],
  },
  {
    id: 'demo',
    label: 'Demo Workspace',
    href: '/demo',
    icon: 'sparkles',
    group: 'governance',
    allowedRoles: [
      'demo_superuser',
      'org_owner',
      'org_admin',
      'dept_manager',
      'policy_manager',
      'reviewer',
      'employee',
      'developer',
    ],
    keywords: ['sandbox', 'fictional', 'simulation', 'scenarios'],
  },
  {
    id: 'docs',
    label: 'Documentation',
    href: '/docs',
    icon: 'book',
    group: 'resources',
    keywords: ['guides', 'api', 'swagger', 'reference', 'help'],
  },
  {
    id: 'home',
    label: 'Landing Page',
    href: '/',
    icon: 'home',
    group: 'resources',
    keywords: ['overview', 'public', 'start'],
  },
];

export const ROLE_DISPLAY_LABELS: Readonly<Record<RoleKey, string>> = {
  platform_super_admin: 'Platform Admin',
  org_owner: 'Owner',
  org_admin: 'Admin',
  dept_manager: 'Manager',
  policy_manager: 'Policy Manager',
  reviewer: 'Reviewer',
  employee: 'Employee',
  auditor: 'Auditor',
  developer: 'Developer',
  service_account: 'AI Agent',
  demo_superuser: 'Demo Superuser',
};

const ROLE_PERMISSION_HINTS: Readonly<Record<RoleKey, readonly Permission[]>> = {
  platform_super_admin: ['organization:manage'],
  org_owner: [
    'policy:read',
    'request:create',
    'request:read',
    'request:review',
    'evidence:read',
    'evidence:upload',
    'audit:read',
    'organization:manage',
    'agent:manage',
    'simulation:execute',
  ],
  org_admin: [
    'policy:read',
    'request:create',
    'request:read',
    'request:review',
    'evidence:read',
    'evidence:upload',
    'audit:read',
    'organization:manage',
    'agent:manage',
    'simulation:execute',
  ],
  dept_manager: [
    'policy:read',
    'request:create',
    'request:read',
    'request:review',
    'evidence:read',
    'audit:read',
  ],
  policy_manager: ['policy:read', 'request:create', 'request:read', 'evidence:read', 'audit:read'],
  reviewer: ['policy:read', 'request:create', 'request:read', 'request:review', 'evidence:read'],
  employee: ['policy:read', 'request:create', 'request:read', 'evidence:read', 'evidence:upload'],
  auditor: ['policy:read', 'request:read', 'evidence:read', 'audit:read'],
  developer: ['policy:read', 'request:create', 'request:read', 'evidence:read', 'agent:manage', 'audit:read'],
  service_account: ['policy:read', 'request:create', 'request:read', 'evidence:read'],
  demo_superuser: [
    'policy:read',
    'request:create',
    'request:read',
    'request:review',
    'evidence:read',
    'evidence:upload',
    'audit:read',
    'agent:manage',
    'simulation:execute',
  ],
};

export function getVisibleNavItems(role: RoleKey): NavItem[] {
  const perms = ROLE_PERMISSION_HINTS[role];
  return NAVIGATION_REGISTRY.filter((item) => {
    if (item.allowedRoles && !item.allowedRoles.includes(role)) {
      return false;
    }
    if (item.requiredPermission && !perms.includes(item.requiredPermission)) {
      return false;
    }
    return true;
  });
}

export function filterNavItems(items: readonly NavItem[], query: string): NavItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...items];
  return items.filter(
    (item) =>
      item.label.toLowerCase().includes(q) ||
      item.href.toLowerCase().includes(q) ||
      item.keywords.some((kw) => kw.includes(q)),
  );
}
