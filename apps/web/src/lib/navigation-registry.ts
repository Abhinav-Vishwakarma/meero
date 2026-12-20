import type { Permission, RoleKey } from '@meero/contracts';

export type NavGroupId = 'workspace' | 'governance' | 'observability' | 'admin' | 'resources';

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
    | 'plus'
    | 'dashboard'
    | 'folder'
    | 'scroll'
    | 'check'
    | 'alert'
    | 'workflow'
    | 'flask'
    | 'chart'
    | 'users'
    | 'bot'
    | 'activity'
    | 'code'
    | 'clipboard'
    | 'bell'
    | 'settings';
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
  { id: 'observability', label: 'Insights & AI' },
  { id: 'admin', label: 'Organization' },
  { id: 'resources', label: 'Resources' },
];

export const NAVIGATION_REGISTRY: readonly NavItem[] = [
  // Workspace
  {
    id: 'overview',
    label: 'Overview',
    href: '/overview',
    icon: 'dashboard',
    group: 'workspace',
    requiredPermission: 'request:read',
    keywords: ['dashboard', 'home', 'summary', 'metrics'],
  },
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
    label: 'Requests',
    href: '/requests',
    icon: 'file',
    group: 'workspace',
    requiredPermission: 'request:read',
    keywords: ['submissions', 'status', 'my requests'],
  },
  {
    id: 'decisions',
    label: 'Decisions',
    href: '/decisions',
    icon: 'check',
    group: 'workspace',
    requiredPermission: 'request:read',
    keywords: ['outcomes', 'approve', 'reject', 'escalate'],
  },
  {
    id: 'evidence',
    label: 'Evidence',
    href: '/evidence',
    icon: 'shield',
    group: 'workspace',
    requiredPermission: 'evidence:read',
    keywords: ['uploads', 'receipts', 'invoices', 'verify'],
  },
  {
    id: 'notifications',
    label: 'Notifications',
    href: '/notifications',
    icon: 'bell',
    group: 'workspace',
    keywords: ['alerts', 'inbox', 'updates'],
  },

  // Governance
  {
    id: 'documents',
    label: 'Company Documents',
    href: '/documents',
    icon: 'folder',
    group: 'governance',
    requiredPermission: 'policy:read',
    keywords: ['knowledge base', 'handbook', 'upload', 'pdf', 'docx'],
  },
  {
    id: 'records',
    label: 'Company Records',
    href: '/records',
    icon: 'clipboard',
    group: 'governance',
    requiredPermission: 'policy:read',
    keywords: ['csv', 'employees', 'customers', 'transactions', 'vendors', 'invoices', 'exceptions'],
  },
  {
    id: 'policies',
    label: 'Policies',
    href: '/policies',
    icon: 'scroll',
    group: 'governance',
    requiredPermission: 'policy:read',
    keywords: ['rules', 'limits', 'publish', 'versions'],
  },
  {
    id: 'approvals',
    label: 'Approval Inbox',
    href: '/approvals',
    icon: 'check',
    group: 'governance',
    requiredPermission: 'request:review',
    keywords: ['review', 'queue', 'escalated', 'sod'],
  },
  {
    id: 'exceptions',
    label: 'Exceptions',
    href: '/exceptions',
    icon: 'alert',
    group: 'governance',
    requiredPermission: 'policy:read',
    keywords: ['waiver', 'override', 'temporary'],
  },
  {
    id: 'workflows',
    label: 'Workflows',
    href: '/workflows',
    icon: 'workflow',
    group: 'governance',
    requiredPermission: 'policy:read',
    keywords: ['automation', 'pipeline', 'react flow'],
  },
  {
    id: 'simulations',
    label: 'Simulation Lab',
    href: '/simulations',
    icon: 'flask',
    group: 'governance',
    requiredPermission: 'simulation:execute',
    keywords: ['paired case', 'sandbox', 'test', 'adversarial'],
  },

  // Insights & AI
  {
    id: 'analytics',
    label: 'Analytics',
    href: '/analytics',
    icon: 'chart',
    group: 'observability',
    requiredPermission: 'request:read',
    keywords: ['charts', 'trends', 'reports'],
  },
  {
    id: 'model-usage',
    label: 'Model Usage',
    href: '/model-usage',
    icon: 'activity',
    group: 'observability',
    requiredPermission: 'audit:read',
    keywords: ['gemini', 'groq', 'decision 2', 'quotas', 'latency'],
  },
  {
    id: 'audit',
    label: 'Audit Logs',
    href: '/audit',
    icon: 'clipboard',
    group: 'observability',
    requiredPermission: 'audit:read',
    keywords: ['compliance', 'export', 'csv', 'trail'],
  },

  // Organization & Developer
  {
    id: 'members',
    label: 'Members & Roles',
    href: '/members',
    icon: 'users',
    group: 'admin',
    requiredPermission: 'organization:manage',
    keywords: ['team', 'invitations', 'departments', 'permissions'],
  },
  {
    id: 'agents',
    label: 'AI Agents',
    href: '/agents',
    icon: 'bot',
    group: 'admin',
    requiredPermission: 'agent:manage',
    keywords: ['service accounts', 'bots', 'tools'],
  },
  {
    id: 'developer',
    label: 'Developer Console',
    href: '/developer',
    icon: 'code',
    group: 'admin',
    requiredPermission: 'agent:manage',
    keywords: ['api keys', 'webhooks', 'swagger', 'playground'],
  },
  {
    id: 'settings',
    label: 'Settings',
    href: '/settings',
    icon: 'settings',
    group: 'admin',
    keywords: ['preferences', 'org', 'theme', 'onboarding'],
  },

  // Resources
  {
    id: 'demo',
    label: 'Demo Workspace',
    href: '/demo',
    icon: 'sparkles',
    group: 'resources',
    keywords: ['sandbox', 'fictional', 'try'],
  },
  {
    id: 'docs',
    label: 'Documentation',
    href: '/docs',
    icon: 'book',
    group: 'resources',
    keywords: ['guides', 'api', 'reference', 'help'],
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
    'policy:create',
    'request:create',
    'request:read',
    'request:review',
    'evidence:read',
    'evidence:upload',
    'evidence:verify',
    'audit:read',
    'organization:manage',
    'agent:manage',
    'simulation:execute',
  ],
  org_admin: [
    'policy:read',
    'policy:create',
    'request:create',
    'request:read',
    'request:review',
    'evidence:read',
    'evidence:upload',
    'evidence:verify',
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
    'simulation:execute',
  ],
  policy_manager: [
    'policy:read',
    'policy:create',
    'request:create',
    'request:read',
    'evidence:read',
    'audit:read',
    'simulation:execute',
  ],
  reviewer: [
    'policy:read',
    'request:create',
    'request:read',
    'request:review',
    'evidence:read',
    'evidence:verify',
    'simulation:execute',
  ],
  employee: [
    'policy:read',
    'request:create',
    'request:read',
    'evidence:read',
    'evidence:upload',
    'simulation:execute',
  ],
  auditor: ['policy:read', 'request:read', 'evidence:read', 'audit:read'],
  developer: [
    'policy:read',
    'request:create',
    'request:read',
    'evidence:read',
    'agent:manage',
    'audit:read',
    'simulation:execute',
  ],
  service_account: ['policy:read', 'request:create', 'request:read', 'evidence:read'],
  demo_superuser: [
    'policy:read',
    'policy:create',
    'request:create',
    'request:read',
    'request:review',
    'evidence:read',
    'evidence:upload',
    'evidence:verify',
    'audit:read',
    'organization:manage',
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
