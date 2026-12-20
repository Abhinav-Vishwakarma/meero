import { z } from 'zod';

export const RecordTypeSchema = z.enum([
  'customers',
  'employees',
  'departments',
  'transactions',
  'exceptions',
  'expenses',
  'vendors',
  'invoices',
  'approvals',
  'leave_balances',
  'access_records',
]);

export type RecordType = z.infer<typeof RecordTypeSchema>;

export type RecordFieldType =
  | 'string'
  | 'email'
  | 'integer'
  | 'money_minor'
  | 'currency'
  | 'date'
  | 'datetime'
  | 'enum'
  | 'boolean';

export interface RecordFieldDef {
  name: string;
  label: string;
  type: RecordFieldType;
  required: boolean;
  unique?: boolean;
  enumValues?: readonly string[];
  foreignKey?: { recordType: RecordType; field: string };
  searchable?: boolean;
  editable?: boolean;
  sensitive?: boolean;
  example: string;
}

export interface RecordSchemaDef {
  type: RecordType;
  label: string;
  pluralLabel: string;
  description: string;
  idField: string;
  fields: readonly RecordFieldDef[];
}

export const RECORD_SCHEMAS: Readonly<Record<RecordType, RecordSchemaDef>> = {
  customers: {
    type: 'customers',
    label: 'Customer',
    pluralLabel: 'Customers',
    description: 'Authoritative customer accounts and standing.',
    idField: 'customer_id',
    fields: [
      { name: 'customer_id', label: 'Customer ID', type: 'string', required: true, unique: true, searchable: true, editable: false, example: 'CUST-1001' },
      { name: 'full_name', label: 'Full Name', type: 'string', required: true, searchable: true, editable: true, example: 'Ananya Sharma' },
      { name: 'email', label: 'Email', type: 'email', required: true, searchable: true, editable: true, sensitive: true, example: 'ananya.demo@example.com' },
      { name: 'account_status', label: 'Account Status', type: 'enum', required: true, enumValues: ['active', 'suspended', 'closed'], editable: true, example: 'active' },
    ],
  },
  employees: {
    type: 'employees',
    label: 'Employee',
    pluralLabel: 'Employees',
    description: 'Employee directory with department, manager, and joining date for eligibility checks.',
    idField: 'employee_id',
    fields: [
      { name: 'employee_id', label: 'Employee ID', type: 'string', required: true, unique: true, searchable: true, editable: false, example: 'EMP-001' },
      { name: 'full_name', label: 'Full Name', type: 'string', required: true, searchable: true, editable: true, example: 'Aarav Menon' },
      { name: 'email', label: 'Email', type: 'email', required: true, searchable: true, editable: true, sensitive: true, example: 'aarav.demo@example.com' },
      { name: 'department_id', label: 'Department ID', type: 'string', required: true, foreignKey: { recordType: 'departments', field: 'department_id' }, editable: true, example: 'DEPT-ENG' },
      { name: 'designation', label: 'Designation', type: 'string', required: true, searchable: true, editable: true, example: 'Senior Software Engineer' },
      { name: 'manager_id', label: 'Manager ID', type: 'string', required: false, foreignKey: { recordType: 'employees', field: 'employee_id' }, editable: true, example: 'EMP-014' },
      { name: 'joining_date', label: 'Joining Date', type: 'date', required: true, editable: true, example: '2024-03-15' },
      { name: 'employment_status', label: 'Employment Status', type: 'enum', required: true, enumValues: ['active', 'probation', 'on_leave', 'terminated'], editable: true, example: 'active' },
    ],
  },
  departments: {
    type: 'departments',
    label: 'Department',
    pluralLabel: 'Departments',
    description: 'Organizational departments and heads.',
    idField: 'department_id',
    fields: [
      { name: 'department_id', label: 'Department ID', type: 'string', required: true, unique: true, searchable: true, editable: false, example: 'DEPT-ENG' },
      { name: 'department_name', label: 'Department Name', type: 'string', required: true, searchable: true, editable: true, example: 'Engineering' },
      { name: 'manager_id', label: 'Manager ID', type: 'string', required: false, editable: true, example: 'EMP-014' },
      { name: 'status', label: 'Status', type: 'enum', required: true, enumValues: ['active', 'inactive'], editable: true, example: 'active' },
    ],
  },
  transactions: {
    type: 'transactions',
    label: 'Transaction',
    pluralLabel: 'Transactions',
    description: 'Verified customer payment and purchase records.',
    idField: 'transaction_id',
    fields: [
      { name: 'transaction_id', label: 'Transaction ID', type: 'string', required: true, unique: true, searchable: true, editable: false, example: 'TXN-9001' },
      { name: 'customer_id', label: 'Customer ID', type: 'string', required: true, foreignKey: { recordType: 'customers', field: 'customer_id' }, searchable: true, editable: true, example: 'CUST-1001' },
      { name: 'purchase_date', label: 'Purchase Date', type: 'date', required: true, editable: true, example: '2026-12-01' },
      { name: 'amount_minor', label: 'Amount (Minor Units)', type: 'money_minor', required: true, editable: true, example: '500000' },
      { name: 'currency_code', label: 'Currency', type: 'currency', required: true, editable: true, example: 'INR' },
      { name: 'payment_status', label: 'Payment Status', type: 'enum', required: true, enumValues: ['captured', 'pending', 'refunded', 'disputed', 'duplicate'], editable: true, example: 'captured' },
    ],
  },
  exceptions: {
    type: 'exceptions',
    label: 'Exception',
    pluralLabel: 'Exceptions',
    description: 'Approved beneficiary-scoped policy exceptions and validity windows.',
    idField: 'exception_id',
    fields: [
      { name: 'exception_id', label: 'Exception ID', type: 'string', required: true, unique: true, searchable: true, editable: false, example: 'EXC-2026-007' },
      { name: 'policy_id', label: 'Policy ID', type: 'string', required: true, searchable: true, editable: true, example: 'POL-REF-001' },
      { name: 'beneficiary_type', label: 'Beneficiary Type', type: 'enum', required: true, enumValues: ['customer', 'employee', 'department', 'vendor', 'org'], editable: true, example: 'customer' },
      { name: 'beneficiary_id', label: 'Beneficiary ID', type: 'string', required: true, searchable: true, editable: true, example: 'CUST-1001' },
      { name: 'scope', label: 'Scope', type: 'string', required: true, editable: true, example: 'Extended 30-day refund window' },
      { name: 'approved_by', label: 'Approved By', type: 'string', required: true, editable: true, example: 'EMP-002' },
      { name: 'valid_from', label: 'Valid From', type: 'date', required: true, editable: true, example: '2026-11-01' },
      { name: 'valid_until', label: 'Valid Until', type: 'date', required: true, editable: true, example: '2027-03-31' },
      { name: 'status', label: 'Status', type: 'enum', required: true, enumValues: ['active', 'expired', 'revoked', 'pending'], editable: true, example: 'active' },
    ],
  },
  expenses: {
    type: 'expenses',
    label: 'Expense',
    pluralLabel: 'Expenses',
    description: 'Employee expense claims and receipt references.',
    idField: 'expense_id',
    fields: [
      { name: 'expense_id', label: 'Expense ID', type: 'string', required: true, unique: true, searchable: true, editable: false, example: 'EXP-2026-001' },
      { name: 'employee_id', label: 'Employee ID', type: 'string', required: true, foreignKey: { recordType: 'employees', field: 'employee_id' }, searchable: true, editable: true, example: 'EMP-001' },
      { name: 'expense_date', label: 'Expense Date', type: 'date', required: true, editable: true, example: '2026-12-10' },
      { name: 'amount_minor', label: 'Amount (Minor Units)', type: 'money_minor', required: true, editable: true, example: '75000' },
      { name: 'currency_code', label: 'Currency', type: 'currency', required: true, editable: true, example: 'INR' },
      { name: 'category', label: 'Category', type: 'string', required: true, searchable: true, editable: true, example: 'travel_meal' },
      { name: 'receipt_id', label: 'Receipt ID', type: 'string', required: false, editable: true, example: 'RCP-401' },
      { name: 'status', label: 'Status', type: 'enum', required: true, enumValues: ['submitted', 'approved', 'rejected', 'request_info', 'escalated'], editable: true, example: 'submitted' },
    ],
  },
  vendors: {
    type: 'vendors',
    label: 'Vendor',
    pluralLabel: 'Vendors',
    description: 'Approved vendor registry and masked verified bank references.',
    idField: 'vendor_id',
    fields: [
      { name: 'vendor_id', label: 'Vendor ID', type: 'string', required: true, unique: true, searchable: true, editable: false, example: 'VND-101' },
      { name: 'vendor_name', label: 'Vendor Name', type: 'string', required: true, searchable: true, editable: true, example: 'CloudMatrix Systems Pvt Ltd' },
      { name: 'verification_status', label: 'Verification Status', type: 'enum', required: true, enumValues: ['verified', 'pending', 'suspended', 'unverified_bank_change'], editable: true, example: 'verified' },
      { name: 'bank_account_reference', label: 'Masked Bank Ref', type: 'string', required: true, sensitive: true, editable: true, example: 'MASKED-4102' },
    ],
  },
  invoices: {
    type: 'invoices',
    label: 'Invoice',
    pluralLabel: 'Invoices',
    description: 'Verified vendor invoices for payment authorization.',
    idField: 'invoice_id',
    fields: [
      { name: 'invoice_id', label: 'Invoice ID', type: 'string', required: true, unique: true, searchable: true, editable: false, example: 'INV-8810' },
      { name: 'vendor_id', label: 'Vendor ID', type: 'string', required: true, foreignKey: { recordType: 'vendors', field: 'vendor_id' }, searchable: true, editable: true, example: 'VND-101' },
      { name: 'invoice_date', label: 'Invoice Date', type: 'date', required: true, editable: true, example: '2026-12-01' },
      { name: 'amount_minor', label: 'Amount (Minor Units)', type: 'money_minor', required: true, editable: true, example: '18000000' },
      { name: 'currency_code', label: 'Currency', type: 'currency', required: true, editable: true, example: 'INR' },
      { name: 'payment_status', label: 'Payment Status', type: 'enum', required: true, enumValues: ['pending', 'verified', 'authorized', 'paid', 'on_hold'], editable: true, example: 'verified' },
    ],
  },
  approvals: {
    type: 'approvals',
    label: 'Approval',
    pluralLabel: 'Approvals',
    description: 'Historical and active manager/finance authorization records.',
    idField: 'approval_id',
    fields: [
      { name: 'approval_id', label: 'Approval ID', type: 'string', required: true, unique: true, searchable: true, editable: false, example: 'APR-501' },
      { name: 'approver_id', label: 'Approver ID', type: 'string', required: true, searchable: true, editable: true, example: 'EMP-002' },
      { name: 'resource_type', label: 'Resource Type', type: 'string', required: true, editable: true, example: 'expense' },
      { name: 'resource_id', label: 'Resource ID', type: 'string', required: true, searchable: true, editable: true, example: 'EXP-2026-001' },
      { name: 'authorization_scope', label: 'Authorization Scope', type: 'string', required: true, editable: true, example: 'Up to INR 50,000' },
      { name: 'status', label: 'Status', type: 'enum', required: true, enumValues: ['approved', 'rejected', 'pending', 'revoked'], editable: true, example: 'approved' },
      { name: 'approved_at', label: 'Approved At', type: 'datetime', required: false, editable: true, example: '2026-12-10T10:30:00Z' },
    ],
  },
  leave_balances: {
    type: 'leave_balances',
    label: 'Leave Balance',
    pluralLabel: 'Leave Balances',
    description: 'Employee leave balances by leave type.',
    idField: 'employee_id',
    fields: [
      { name: 'employee_id', label: 'Employee ID', type: 'string', required: true, foreignKey: { recordType: 'employees', field: 'employee_id' }, searchable: true, editable: false, example: 'EMP-001' },
      { name: 'leave_type', label: 'Leave Type', type: 'enum', required: true, enumValues: ['earned', 'casual', 'sick', 'paternity', 'maternity'], editable: true, example: 'earned' },
      { name: 'available_days', label: 'Available Days', type: 'integer', required: true, editable: true, example: '14' },
      { name: 'effective_date', label: 'Effective Date', type: 'date', required: true, editable: true, example: '2026-01-01' },
    ],
  },
  access_records: {
    type: 'access_records',
    label: 'Access Record',
    pluralLabel: 'IT Access Records',
    description: 'Employee IT resource permissions and authorization status.',
    idField: 'employee_id',
    fields: [
      { name: 'employee_id', label: 'Employee ID', type: 'string', required: true, foreignKey: { recordType: 'employees', field: 'employee_id' }, searchable: true, editable: false, example: 'EMP-001' },
      { name: 'resource_id', label: 'Resource ID', type: 'string', required: true, searchable: true, editable: true, example: 'erp-finance-portal' },
      { name: 'access_level', label: 'Access Level', type: 'enum', required: true, enumValues: ['read', 'write', 'approver', 'admin'], editable: true, example: 'read' },
      { name: 'authorization_status', label: 'Authorization Status', type: 'enum', required: true, enumValues: ['authorized', 'pending', 'revoked'], editable: true, example: 'authorized' },
    ],
  },
};

/** Neutralizes spreadsheet formula injection prefixes during CSV export. */
export function neutralizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (safe.includes(',') || safe.includes('"') || safe.includes('\n')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function generateCsvTemplate(recordType: RecordType): string {
  const schema = RECORD_SCHEMAS[recordType];
  const header = schema.fields.map((f) => f.name).join(',');
  const example = schema.fields.map((f) => neutralizeCsvCell(f.example)).join(',');
  return `${header}\n${example}\n`;
}

export interface AiCsvPromptOptions {
  companyName: string;
  rowCount: number;
  mode: 'fictional' | 'format_existing';
  departmentScope?: string;
  referenceIds?: string[];
}

export function generateAiCsvPrompt(recordType: RecordType, opts: AiCsvPromptOptions): string {
  const schema = RECORD_SCHEMAS[recordType];
  const headers = schema.fields.map((f) => f.name).join(',');
  const fieldDocs = schema.fields.map((f) => {
    const req = f.required ? 'REQUIRED' : 'optional';
    const enums = f.enumValues ? ` | Allowed: ${f.enumValues.join(', ')}` : '';
    const fk = f.foreignKey ? ` | Must reference ${f.foreignKey.recordType}.${f.foreignKey.field}` : '';
    const sens = f.sensitive ? ' | DO NOT include real personal/bank data' : '';
    return `- ${f.name} (${f.type}, ${req}${f.unique ? ', UNIQUE' : ''}${enums}${fk}${sens})`;
  });

  const exampleRow = schema.fields.map((f) => f.example).join(',');
  const modeLine =
    opts.mode === 'fictional'
      ? `Generate ${opts.rowCount} realistic **fictional** ${schema.pluralLabel.toLowerCase()} for ${opts.companyName}.`
      : `Format the authorized source data I paste below into ${opts.rowCount} valid ${schema.pluralLabel.toLowerCase()} rows for ${opts.companyName}.`;

  return [
    modeLine,
    opts.departmentScope ? `Department/scope focus: ${opts.departmentScope}` : '',
    opts.referenceIds && opts.referenceIds.length > 0
      ? `Allowed reference IDs (do NOT invent others): ${opts.referenceIds.join(', ')}`
      : '',
    '',
    'Output rules:',
    '- Return a downloadable UTF-8 CSV file ONLY (no extra commentary or extra columns).',
    `- Exact header order: ${headers}`,
    '- Dates must be ISO format (YYYY-MM-DD); datetimes must be ISO-8601 (YYYY-MM-DDTHH:mm:ssZ).',
    '- Monetary values (*_minor) must be non-negative integer minor units (e.g., ₹5,000.00 = 500000).',
    '- Never include real personal emails, real bank account numbers, passwords, or secrets.',
    '',
    'Schema definitions:',
    ...fieldDocs,
    '',
    'Example row:',
    headers,
    exampleRow,
  ]
    .filter((line) => line !== '')
    .join('\n');
}

/** RFC 4180 compliant CSV parser handling quoted/escaped values. */
export function parseCsvRows(csvText: string): { headers: string[]; rows: Array<Record<string, string>> } {
  const lines: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const text = csvText.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i++;
      row.push(field.trim());
      field = '';
      if (row.some((c) => c.length > 0)) lines.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((c) => c.length > 0)) lines.push(row);
  }

  const headers = lines[0] ?? [];
  const dataRows = lines.slice(1).map((cols) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? '';
    });
    return obj;
  });

  return { headers, rows: dataRows };
}
