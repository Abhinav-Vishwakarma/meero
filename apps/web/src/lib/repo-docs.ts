import { existsSync, readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';

export interface RepoDocEntry {
  slug: string[];
  href: string;
  group: string;
  title: string;
  relPath: string;
}

function getDocsRoot(): string | null {
  const candidates = [
    resolve(process.cwd(), '../../docs'),
    resolve(process.cwd(), 'docs'),
  ];
  for (const dir of candidates) {
    if (existsSync(dir)) return dir;
  }
  return null;
}

interface NavSectionDef {
  group: string;
  items: Array<{ title: string; path: string }>;
}

/**
 * Curated judge-friendly public documentation sidebar in the exact required 6-section order.
 * Internal tracking, agent handoff, issue/security registers, and raw debugging logs
 * are intentionally EXCLUDED from public navigation (files remain preserved in repo).
 */
const PUBLIC_NAV_SECTIONS: readonly NavSectionDef[] = [
  {
    group: '1. Getting Started',
    items: [
      { title: 'Introduction', path: 'README' },
      { title: 'Quick Start', path: 'testing/MANUAL_TESTING_GUIDE' },
      { title: 'Supported Capabilities', path: 'audits/FEATURE_CAPABILITIES' },
      { title: 'Product Overview', path: 'product/PRODUCT_REQUIREMENTS' },
    ],
  },
  {
    group: '2. For Judges',
    items: [
      { title: 'Judge Evaluation API', path: 'features/29-challenge-api' },
      { title: 'Judge Testing Guide', path: 'hackathon/JUDGE_TESTING_GUIDE' },
      { title: 'Supported Record Schemas', path: 'testing/TEST_DATA_REQUIREMENTS' },
      { title: 'AI Test Generation Prompt', path: 'testing/TEST_DATA_GENERATION_PROMPT' },
      { title: 'Bulk Testing Guide', path: 'hackathon/BULK_TESTING_GUIDE' },
      { title: 'Hackathon Test Cases', path: 'testing/HACKATHON_TEST_CASES' },
      { title: 'Expected Outputs', path: 'testing/EXPECTED_OUTPUTS' },
      { title: 'Evaluation Results', path: 'testing/TEST_EXECUTION_REPORT' },
      { title: 'Requirement Mapping', path: 'hackathon/REQUIREMENT_MAPPING' },
      { title: 'Demonstration Guide', path: 'hackathon/DEMONSTRATION_SCRIPT' },
    ],
  },
  {
    group: '3. User Guide',
    items: [
      { title: 'Authentication & Org Setup', path: 'features/01-authentication' },
      { title: 'Chat Assistant', path: 'features/03-chat-assistant' },
      { title: 'Slash Commands', path: 'features/04-slash-commands' },
      { title: 'Company Records', path: 'features/08-company-records' },
      { title: 'CSV Import and Export', path: 'features/09-csv-import-export' },
      { title: 'Document Management', path: 'features/11-document-management' },
      { title: 'Policy Creation & Versioning', path: 'features/13-policy-editing-versioning' },
      { title: 'Refund Evaluation', path: 'features/15-refund-workflow' },
      { title: 'Expense Evaluation', path: 'features/16-expense-workflow' },
      { title: 'Vendor Payment Evaluation', path: 'features/17-vendor-payment-workflow' },
      { title: 'Exception Management', path: 'features/18-exception-management' },
      { title: 'Evidence Verification', path: 'features/19-evidence-verification' },
      { title: 'Approval Workflows', path: 'features/21-approval-workflows' },
      { title: 'References and Citations', path: 'features/27-references-and-citations' },
      { title: 'Audit Trail', path: 'features/25-audit-trail' },
    ],
  },
  {
    group: '4. How It Works',
    items: [
      { title: 'System Architecture', path: 'architecture/SYSTEM_ARCHITECTURE' },
      { title: 'System Flow', path: 'architecture/SYSTEM_FLOW' },
      { title: 'Data Flow', path: 'architecture/DATA_FLOW' },
      { title: 'Agent Architecture', path: 'architecture/AGENT_ARCHITECTURE' },
      { title: 'AI Pipeline', path: 'architecture/AI_PIPELINE' },
      { title: 'Deterministic Decision Engine', path: 'features/20-decision-engine' },
      { title: 'Policy Evaluation', path: 'architecture/POLICY_EVALUATION' },
      { title: 'Record Retrieval', path: 'architecture/RECORD_RETRIEVAL' },
      { title: 'Vector Search', path: 'architecture/VECTOR_SEARCH' },
      { title: 'Data Model', path: 'architecture/DATA_MODEL' },
      { title: 'Storage Architecture', path: 'architecture/STORAGE_ARCHITECTURE' },
    ],
  },
  {
    group: '5. Security and Reliability',
    items: [
      { title: 'AI Security', path: 'security/AI_SECURITY' },
      { title: 'Evidence Trust Model', path: 'security/FILE_SECURITY' },
      { title: 'Authentication & Authorization', path: 'security/AUTHENTICATION' },
      { title: 'Data Protection', path: 'security/DATA_PROTECTION' },
      { title: 'Tenant Isolation', path: 'security/TENANT_ISOLATION' },
      { title: 'Security Rules', path: 'security/SECURITY_RULES' },
      { title: 'Performance', path: 'engineering/PERFORMANCE' },
      { title: 'Known Limitations', path: 'audits/KNOWN_LIMITATIONS' },
    ],
  },
  {
    group: '6. Developer Guide',
    items: [
      { title: 'API Reference', path: 'architecture/API_CONTRACTS' },
      { title: 'Local Development Setup', path: 'testing/TEST_ENVIRONMENT' },
      { title: 'Deployment', path: 'engineering/DEPLOYMENT' },
      { title: 'Testing Strategy', path: 'engineering/TESTING_STRATEGY' },
      { title: 'ADR-0001 Modular Monolith', path: 'adr/ADR-0001-modular-monolith-and-monorepo' },
      { title: 'ADR-0002 Gemini & Groq Gateway', path: 'adr/ADR-0002-gemini-primary-groq-fallback-gateway' },
      { title: 'ADR-0003 Swagger & Docs', path: 'adr/ADR-0003-swagger-and-fumadocs' },
      { title: 'ADR-0004 Decision Firewall', path: 'adr/ADR-0004-deterministic-policy-and-decision-firewall' },
    ],
  },
];

const ALLOWED_PUBLIC_PATHS = new Set<string>(
  PUBLIC_NAV_SECTIONS.flatMap((section) => section.items.map((item) => item.path)),
);

export function listAllRepoDocs(): RepoDocEntry[] {
  const root = getDocsRoot();
  if (!root) return [];

  const items: RepoDocEntry[] = [];
  for (const section of PUBLIC_NAV_SECTIONS) {
    for (const item of section.items) {
      const fullPath = resolve(root, `${item.path}.md`);
      if (!existsSync(fullPath)) continue;
      const slug = item.path.split('/');
      items.push({
        slug,
        href: item.path === 'README' ? '/docs' : `/docs/${slug.map(encodeURIComponent).join('/')}`,
        group: section.group,
        title: item.title,
        relPath: `docs/${item.path}.md`,
      });
    }
  }
  return items;
}

export function readRepoDocContent(slugParts?: string[]): { entry: RepoDocEntry; content: string } | null {
  const root = getDocsRoot();
  if (!root) return null;

  const rawParts =
    slugParts && slugParts.length > 0
      ? slugParts.map((p) => decodeURIComponent(p))
      : ['README'];

  // Strip optional trailing ".md" so direct relative doc links resolve cleanly
  const safeParts = rawParts.map((part, idx) =>
    idx === rawParts.length - 1 && part.endsWith('.md') ? part.slice(0, -3) : part,
  );

  if (safeParts.some((p) => p.includes('..') || p.includes('/') || p.includes('\\'))) {
    return null;
  }

  const normalizedKey = safeParts.join('/');
  if (!ALLOWED_PUBLIC_PATHS.has(normalizedKey)) {
    return null;
  }

  const candidate = resolve(root, `${normalizedKey}.md`);
  if (!candidate.startsWith(root) || !existsSync(candidate)) {
    return null;
  }

  const content = readFileSync(candidate, 'utf8');
  const rel = relative(root, candidate).replace(/\\/g, '/');
  const section = PUBLIC_NAV_SECTIONS.find((s) => s.items.some((i) => i.path === normalizedKey));
  const item = section?.items.find((i) => i.path === normalizedKey);

  return {
    entry: {
      slug: safeParts,
      href: normalizedKey === 'README' ? '/docs' : `/docs/${safeParts.map(encodeURIComponent).join('/')}`,
      group: section?.group ?? 'Docs',
      title: item?.title ?? normalizedKey,
      relPath: `docs/${rel}`,
    },
    content,
  };
}
