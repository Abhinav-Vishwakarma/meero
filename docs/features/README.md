# Features Index — Meero

| # | Feature | Status | Primary Route / Surface | AI Involvement |
|---:|---|---|---|---|
| 01 | [Authentication & Clerk Identity](./01-authentication.md) | `WORKING` | `/sign-in, /sign-up, /access-denied` | None |
| 02 | [Organization Management & Onboarding](./02-organization-management.md) | `IMPLEMENTED_UNVERIFIED` | `/organization, /onboarding, /members, /settings` | None |
| 03 | [Chat-First AI Assistant](./03-chat-assistant.md) | `WORKING` | `/assistant` | Gemini -> Groq only for unstructured NL/RAG |
| 04 | [Slash Command Registry (16 Commands)](./04-slash-commands.md) | `WORKING` | `/assistant` | None (0 AI calls to open/filter) |
| 05 | [Browser-Native Voice Input (Web Speech API)](./05-voice-input.md) | `IMPLEMENTED_UNVERIFIED` | `/assistant` | None (browser vendor speech service) |
| 06 | [Conversation Management & Collapsible Sidebar](./06-conversation-management.md) | `IMPLEMENTED_UNVERIFIED` | `/assistant, /conversations` | None |
| 07 | [File Attachments & Upload Security](./07-file-attachments.md) | `IMPLEMENTED_UNVERIFIED` | `/assistant, /evidence, /documents` | None |
| 08 | [Company Records Hub (11 Modules)](./08-company-records.md) | `IMPLEMENTED_UNVERIFIED` | `/records, /records/[type]` | None (0 AI calls) |
| 09 | [CSV Import & Formula-Safe Export](./09-csv-import-export.md) | `IMPLEMENTED_UNVERIFIED` | `/records/[type], /assistant (/import)` | None (0 AI calls) |
| 10 | [Schema-Driven AI CSV Prompt Generator](./10-ai-csv-prompt-generation.md) | `WORKING` | `/records/[type], /assistant (/import)` | None (0 AI calls) |
| 11 | [Company Documents & Knowledge Ingestion](./11-document-management.md) | `IMPLEMENTED_UNVERIFIED` | `/documents` | Embedding on approve (gemini-embedding-2) |
| 12 | [Policy Creation & Draft Extraction](./12-policy-creation.md) | `PARTIAL` | `/policies/new, /assistant (/policy-create)` | Optional Gemini -> Groq for drafting |
| 13 | [Policy Editing, Diff & Immutable Versioning](./13-policy-editing-versioning.md) | `PARTIAL` | `/policies/[id], /assistant (/policy-edit)` | 0-1 calls (NL instructions only) |
| 14 | [Qdrant Knowledge Retrieval & RAG](./14-knowledge-retrieval-rag.md) | `IMPLEMENTED_UNVERIFIED` | `/assistant, /documents` | gemini-embedding-2 (768-dim) + Gemini -> Groq |
| 15 | [Customer Refund Workflow (/refund)](./15-refund-workflow.md) | `PARTIAL` | `/assistant, /requests` | 0 (structured) |
| 16 | [Employee Expense Workflow (/expense)](./16-expense-workflow.md) | `PARTIAL` | `/assistant, /requests` | 0 (structured) |
| 17 | [Vendor Payment Verification (/payment)](./17-vendor-payment-workflow.md) | `PARTIAL` | `/assistant, /requests` | 0 (structured) |
| 18 | [Exception Register & Waivers](./18-exception-management.md) | `IMPLEMENTED_UNVERIFIED` | `/exceptions` | None |
| 19 | [Evidence Management & Authority Ranking](./19-evidence-verification.md) | `IMPLEMENTED_UNVERIFIED` | `/evidence` | None |
| 20 | [Deterministic Decision Engine](./20-decision-engine.md) | `WORKING` | `Headless package` | None (0 AI calls; optional Decision 2 advisory) |
| 21 | [Human Approval Inbox & SoD](./21-approval-workflows.md) | `IMPLEMENTED_UNVERIFIED` | `/approvals` | None |
| 22 | [Advanced Controls Shell & Admin Suite](./22-advanced-controls.md) | `WORKING` | `/overview, /records, /policies, /documents, /evidence, /approvals, /exceptions, /workflows, /analytics, /developer, /audit, /model-usage, /members, /settings` | None |
| 23 | [Structured Pino API Logging & Correlation IDs](./23-api-logging.md) | `WORKING` | `apps/api` | None |
| 24 | [AI Usage & Token Consumption Metrics](./24-ai-usage-tracking.md) | `PARTIAL` | `/model-usage` | Tracks Gemini/Groq/Decision 2 |
| 25 | [Immutable Audit Trail & Activity Feed](./25-audit-trail.md) | `IMPLEMENTED_UNVERIFIED` | `/audit, /activity` | None |
| 26 | [SSE Streaming & Live Activity Indicators](./26-streaming-and-activity.md) | `WORKING` | `/assistant` | None |
| 27 | [Deduplicated References & Collapsible Citations](./27-references-and-citations.md) | `WORKING` | `/assistant` | None |
| 28 | [Full-Viewport Landing Page & Star Field](./28-landing-page.md) | `WORKING` | `/` | None |
| 29 | [Isolated Deception Challenge Evaluation API](./29-challenge-api.md) | `WORKING` | `POST /api/v1/challenge/evaluate` | None (0 AI calls) |
