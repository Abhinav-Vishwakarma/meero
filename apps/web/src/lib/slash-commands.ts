import type { Permission } from '@meero/contracts';

export type SlashCommandId =
  | 'refund'
  | 'expense'
  | 'payment'
  | 'employee'
  | 'customer'
  | 'transaction'
  | 'policy'
  | 'policy-create'
  | 'policy-edit'
  | 'exception'
  | 'import'
  | 'records'
  | 'status'
  | 'history'
  | 'organization'
  | 'help';

export type SlashCommandGroup = 'decisions' | 'records' | 'policies' | 'system';

export interface SlashCommandDef {
  id: SlashCommandId;
  command: `/${SlashCommandId}`;
  label: string;
  description: string;
  group: SlashCommandGroup;
  requiredPermission?: Permission;
  keywords: readonly string[];
  zeroAiCalls: boolean;
}

/**
 * Centralized, permission-aware slash-command registry.
 * Opening, searching, and rendering structured forms require ZERO AI API calls.
 */
export const SLASH_COMMANDS: readonly SlashCommandDef[] = [
  {
    id: 'refund',
    command: '/refund',
    label: 'Evaluate Refund',
    description: 'Select customer & transaction and evaluate refund policy deterministically',
    group: 'decisions',
    requiredPermission: 'request:create',
    keywords: ['return', 'customer', 'cancel', 'refund', 'day 21'],
    zeroAiCalls: true,
  },
  {
    id: 'expense',
    command: '/expense',
    label: 'Submit Expense',
    description: 'Select employee, attach receipt, and evaluate reimbursement',
    group: 'decisions',
    requiredPermission: 'request:create',
    keywords: ['reimburse', 'travel', 'meal', 'receipt', 'expense'],
    zeroAiCalls: true,
  },
  {
    id: 'payment',
    command: '/payment',
    label: 'Verify Vendor Payment',
    description: 'Check vendor bank verification, invoice balance & approval authority',
    group: 'decisions',
    requiredPermission: 'request:create',
    keywords: ['vendor', 'invoice', 'bank', 'wire', 'payment'],
    zeroAiCalls: true,
  },
  {
    id: 'employee',
    command: '/employee',
    label: 'Employees',
    description: 'Search, inspect, or add employee records',
    group: 'records',
    requiredPermission: 'policy:read',
    keywords: ['staff', 'team', 'manager', 'joining date'],
    zeroAiCalls: true,
  },
  {
    id: 'customer',
    command: '/customer',
    label: 'Customers',
    description: 'Search, inspect, or add customer records',
    group: 'records',
    requiredPermission: 'policy:read',
    keywords: ['account', 'client', 'buyer'],
    zeroAiCalls: true,
  },
  {
    id: 'transaction',
    command: '/transaction',
    label: 'Transactions',
    description: 'Search verified customer orders and purchase dates',
    group: 'records',
    requiredPermission: 'policy:read',
    keywords: ['order', 'purchase', 'ledger', 'payment'],
    zeroAiCalls: true,
  },
  {
    id: 'records',
    command: '/records',
    label: 'All Company Records',
    description: 'Browse all 11 verified company record types',
    group: 'records',
    requiredPermission: 'policy:read',
    keywords: ['database', 'vendors', 'invoices', 'lookup'],
    zeroAiCalls: true,
  },
  {
    id: 'import',
    command: '/import',
    label: 'Import CSV Data',
    description: 'Copy schema AI prompt, download template, validate & import CSV',
    group: 'records',
    requiredPermission: 'policy:create',
    keywords: ['csv', 'upload', 'bulk', 'prompt', 'template'],
    zeroAiCalls: true,
  },
  {
    id: 'policy',
    command: '/policy',
    label: 'Find Policy',
    description: 'Search and inspect active company policies',
    group: 'policies',
    requiredPermission: 'policy:read',
    keywords: ['rules', 'limits', 'handbook', 'window'],
    zeroAiCalls: true,
  },
  {
    id: 'policy-create',
    command: '/policy-create',
    label: 'Create Policy',
    description: 'Draft a new policy with executable rules & Markdown review',
    group: 'policies',
    requiredPermission: 'policy:create',
    keywords: ['new policy', 'draft', 'rule', 'publish'],
    zeroAiCalls: false,
  },
  {
    id: 'policy-edit',
    command: '/policy-edit',
    label: 'Edit Policy',
    description: 'Update an active policy (e.g. 14 → 30 days) with old-vs-new diff',
    group: 'policies',
    requiredPermission: 'policy:create',
    keywords: ['amend', 'update', 'window', 'version', 'diff'],
    zeroAiCalls: true,
  },
  {
    id: 'exception',
    command: '/exception',
    label: 'Policy Exception',
    description: 'Create or inspect beneficiary-scoped policy waivers',
    group: 'policies',
    requiredPermission: 'policy:read',
    keywords: ['waiver', 'extension', 'override', 'exception'],
    zeroAiCalls: true,
  },
  {
    id: 'status',
    command: '/status',
    label: 'Request Status',
    description: 'View your recent submitted requests and decisions',
    group: 'system',
    requiredPermission: 'request:read',
    keywords: ['track', 'pending', 'approved', 'rejected'],
    zeroAiCalls: true,
  },
  {
    id: 'history',
    command: '/history',
    label: 'Activity History',
    description: 'Open recent organizational events and audit entries',
    group: 'system',
    requiredPermission: 'audit:read',
    keywords: ['audit', 'log', 'timeline'],
    zeroAiCalls: true,
  },
  {
    id: 'organization',
    command: '/organization',
    label: 'Organization',
    description: 'View organization profile, setup checklist & settings',
    group: 'system',
    keywords: ['workspace', 'company', 'onboarding', 'settings'],
    zeroAiCalls: true,
  },
  {
    id: 'help',
    command: '/help',
    label: 'Show Available Actions',
    description: 'List all slash commands available to your role',
    group: 'system',
    keywords: ['commands', 'guide', 'actions'],
    zeroAiCalls: true,
  },
];

export function filterSlashCommands(
  query: string,
  allowedPermissions?: readonly Permission[],
): SlashCommandDef[] {
  const q = query.replace(/^\//, '').trim().toLowerCase();
  return SLASH_COMMANDS.filter((cmd) => {
    if (
      allowedPermissions &&
      cmd.requiredPermission &&
      !allowedPermissions.includes(cmd.requiredPermission)
    ) {
      return false;
    }
    if (!q) return true;
    return (
      cmd.id.includes(q) ||
      cmd.label.toLowerCase().includes(q) ||
      cmd.description.toLowerCase().includes(q) ||
      cmd.keywords.some((kw) => kw.includes(q))
    );
  });
}
