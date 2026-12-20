export interface PublicDocSection {
  heading: string;
  body: string;
  code?: string;
}

export interface PublicDocPage {
  slug: string;
  title: string;
  description: string;
  category: string;
  sections: readonly PublicDocSection[];
}

/**
 * Strictly PUBLIC Meero documentation source (separate from confidential root docs/).
 * Synchronized with actual @meero/api endpoints and @meero/contracts schemas.
 */
export const PUBLIC_DOCS: readonly PublicDocPage[] = [
  {
    slug: 'overview',
    title: 'Welcome to Meero',
    description: 'Multi-source Evidence Evaluation and Risk Orchestration — Verify before you act.',
    category: 'Introduction',
    sections: [
      {
        heading: 'What is Meero?',
        body: 'Meero is a universal AI Decision Firewall for organizations, employees, managers, and autonomous AI agents. Every consequential request is evaluated against active versioned policies and authoritative evidence before any sensitive action executes.',
      },
      {
        heading: 'Four Canonical Outcomes',
        body: 'Every evaluation returns strictly one of approve, reject, request_info, or escalate — with pinned policy and evidence version IDs, reason codes, and simulated action status during the hackathon phase.',
      },
    ],
  },
  {
    slug: 'getting-started',
    title: 'Getting Started',
    description: 'Run Meero locally with Docker Compose, PostgreSQL, Redis, Fastify, and Next.js.',
    category: 'Introduction',
    sections: [
      {
        heading: 'Prerequisites',
        body: 'Node.js 22+, pnpm 10+, and Docker Desktop (for local PostgreSQL 16 and Redis 7).',
      },
      {
        heading: 'Local Setup Commands',
        body: 'Copy .env.example to .env, start infrastructure, run additive migrations, seed the isolated fictional demo org, and start both apps.',
        code: `pnpm install
cp .env.example .env
pnpm run infra:up
pnpm run db:migrate
pnpm run db:seed
pnpm run dev:api   # http://localhost:3001
pnpm run dev:web   # http://localhost:3000`,
      },
    ],
  },
  {
    slug: 'architecture',
    title: 'Architecture Overview',
    description: 'Modular monolith, Gemini primary + Groq fallback gateway, and deterministic decision engine.',
    category: 'Platform',
    sections: [
      {
        heading: 'Deterministic Firewall Boundary',
        body: 'LLMs are used strictly for extraction and safe explanation drafting behind @meero/model-gateway (Google Gemini primary, Groq fallback). Binding permissions, monetary limits (integer minor units), policy evaluation, and conflict detection run deterministically inside @meero/decision-engine and @meero/authorization.',
      },
      {
        heading: 'Prompt-Injection & Evidence Controls',
        body: 'All external documents, messages, and emails are wrapped in untrusted data delimiters. Quarantined files are excluded, requester statements are never treated as verified facts, missing evidence returns request_info (never auto-reject), and equal-authority conflicts escalate for human review.',
      },
    ],
  },
  {
    slug: 'authentication',
    title: 'Authentication & Permissions',
    description: 'Clerk JWT verification, service accounts, resource:action:scope RBAC, and tenant isolation.',
    category: 'Security',
    sections: [
      {
        heading: 'Human & Machine Identities',
        body: 'Human users authenticate with Clerk JWTs verified server-side via @meero/identity. Autonomous AI agents use dedicated service accounts authenticated with SHA-256 hashed API keys and explicit tool allowlists.',
      },
      {
        heading: 'Deny-by-Default RBAC & Demo Isolation',
        body: 'Every protected route enforces authorize(actor, permission, context) on the backend with organization_id scoping, separation of duties (no self-approval), expiring delegations, and exact minor-unit approval limits. Demo Superuser is isolated strictly to fictional demo orgs (is_demo = true).',
      },
    ],
  },
  {
    slug: 'api-reference',
    title: 'API Reference',
    description: 'Platform REST & SSE endpoints synchronized with @fastify/swagger OpenAPI 3.1.',
    category: 'API',
    sections: [
      {
        heading: 'Interactive Swagger UI (Dev/Test)',
        body: 'When ENABLE_SWAGGER_UI is enabled on apps/api, interactive OpenAPI 3.1 docs are served at /docs and raw JSON at /docs/json. In production, Swagger defaults off (ENABLE_SWAGGER_UI=false).',
      },
      {
        heading: 'Core Endpoints',
        body: 'GET /health/live · GET /health/ready · GET /api/v1/auth/me · POST /api/v1/decisions/evaluate · GET /api/v1/runs/:runId/events (SSE with Last-Event-ID replay & 15s heartbeat) · POST /api/v1/runs/:runId/cancel · GET /api/v1/metrics (audit:read).',
      },
      {
        heading: 'Example Request (Fictional Data)',
        body: 'All amounts use integer minor units (25000 = $250.00). Never send floating-point amounts.',
        code: `POST /api/v1/decisions/evaluate
Authorization: Bearer <clerk-jwt>
Content-Type: application/json

{
  "requestId": "11111111-1111-4111-8111-111111111111",
  "organizationId": "22222222-2222-4222-8222-222222222222",
  "category": "expense",
  "actionType": "reimburse_expense",
  "targetResource": "emp-demo-01",
  "money": { "amountMinor": 25000, "currencyCode": "USD" },
  "requesterMessage": "Client workshop supplies with receipt."
}`,
      },
    ],
  },
  {
    slug: 'judge-evaluation',
    title: 'Judge Evaluation Guide',
    description: 'Self-contained deterministic test cases, the isolated challenge API, and authenticated bulk scoring.',
    category: 'Hackathon',
    sections: [
      {
        heading: 'What the evaluator accepts',
        body: 'Each isolated case supplies its own request, evidence, policies, exceptions, and evaluation dates. The evaluator does not read uploaded files, organization records, previous chats, or vector-search content. Monetary values are non-negative integer minor units; timestamps are ISO-8601 UTC.',
      },
      {
        heading: 'Executable rules',
        body: 'Active, effective policies can enforce a maximum amount, currency, receipt requirement, evidence source types, refund calendar-day window, employee tenure, and vendor-bank verification. Exception registers may be available, unavailable, or conflicting. Requester claims and unverified documents never become authoritative evidence.',
      },
      {
        heading: 'Public challenge API',
        body: 'POST /api/v1/challenge/evaluate is the isolated provisional organizer endpoint. It accepts a DecisionRequestInput JSON object with no authentication and returns exactly case_id, decision, reason_code, evidence_ids, missing_fields, explanation, and simulated. The endpoint is independent of the authenticated bulk workspace.',
      },
      {
        heading: 'Bulk workspace',
        body: 'Signed-in organization owners, administrators, and developers with agent:manage can open /developer/judge. It accepts { cases: [{ request, expected? }] }, validates up to 100 unique UUID request IDs, evaluates sequentially with at least three seconds between starts, and keeps expected metadata outside the evaluator input.',
      },
    ],
  },
  {
    slug: 'integrations',
    title: 'Integrations & Storage',
    description: 'Neon PostgreSQL, Upstash Redis, Blomp S3 (path-style), Gemini, Groq, and Langfuse.',
    category: 'Platform',
    sections: [
      {
        heading: 'Environment-Driven Switching',
        body: 'Switch seamlessly between local Docker Compose and managed production services via DB_DRIVER (local | neon) and CACHE_DRIVER (local | upstash). All variables are validated fail-fast at startup using Zod.',
      },
      {
        heading: 'Private Object Storage (Blomp S3)',
        body: 'Evidence uploads use path-style S3 addressing (BLOMP_FORCE_PATH_STYLE=true), tenant-scoped object keys (org/{orgId}/{itemId}/{versionId}/{uuid}), magic-byte MIME validation, sanitized filenames, and SHA-256 integrity hashes.',
      },
    ],
  },
];

export function findPublicDoc(slugParts?: readonly string[]): PublicDocPage | undefined {
  const key = !slugParts || slugParts.length === 0 ? 'overview' : slugParts.join('/');
  return PUBLIC_DOCS.find((doc) => doc.slug === key);
}

export function searchPublicDocs(query: string): PublicDocPage[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...PUBLIC_DOCS];
  return PUBLIC_DOCS.filter(
    (doc) =>
      doc.title.toLowerCase().includes(q) ||
      doc.description.toLowerCase().includes(q) ||
      doc.sections.some(
        (s) => s.heading.toLowerCase().includes(q) || s.body.toLowerCase().includes(q),
      ),
  );
}
