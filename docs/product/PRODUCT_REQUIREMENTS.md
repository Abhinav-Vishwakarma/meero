# Product Requirements — Meero

**Meero** (**M**ulti-source **E**vidence **E**valuation and **R**isk **O**rchestration) — *"Verify before you act."*

## 1. Vision & Problem

Autonomous AI agents and organizational employees frequently request actions (refunds, purchases, exceptions, access changes, payouts) supported by mixed-trust sources — PDFs, emails, claims, and system records. Unchecked LLMs are vulnerable to persuasive language, prompt injection, outdated policies, and fabricated authority.

Meero acts as a **Universal AI Decision Firewall**: every consequential request is normalized, cross-checked against **active versioned policies** and **authoritative multi-source evidence**, evaluated with **deterministic rules**, and routed to one of four explainable outcomes (`approve`, `reject`, `request_info`, `escalate`) before any action executes.

## 2. Core Product Capabilities

1. **Multi-source Evidence Evaluation:** Ingest uploaded files and authoritative records, hash/verify integrity, rank source authority, detect conflicts and missing records.
2. **Deterministic Policy Engine:** Versioned, effective-dated policy rules evaluated outside the LLM with exact minor-unit monetary math and exception checks.
3. **Explainable Decision Firewall:** Outputs `approve`, `reject`, `request_info`, or `escalate` with pinned policy/evidence versions and safe rationales.
4. **Human-in-the-Loop Approvals:** Approval inbox, separation of duties, approval limits, expiring delegations, and auditable overrides.
5. **Gemini-Inspired Conversational Experience:** Chat-first employee assistant powered by Vercel AI Elements with live SSE agent activity timeline and typed cards.
6. **Public Documentation & API Reference:** Searchable **Fumadocs** website + interactive **Swagger** OpenAPI UI.
7. **Isolated Demo Workspace:** Safe sandbox using fictional data and simulated actions for hackathon evaluation and onboarding.

## 3. Non-Goals (Hackathon Phase)

- Real monetary transfers, live ERP mutations, or unsimulated external side effects.
- Premature microservices decomposition.
- Arbitrary LLM-generated UI code or raw HTML execution.
- Exposing hidden model chain-of-thought.
