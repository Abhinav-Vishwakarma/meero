# User Roles

Authoritative role definitions referenced by `docs/security/PERMISSION_MATRIX.md`.

| Role | Key | Description |
|---|---|---|
| Platform Super Admin | `platform_super_admin` | Platform infrastructure/lifecycle operations only. No routine tenant data access. |
| Organization Owner | `org_owner` | Full administrative, policy, approval, billing, and role control within their organization. |
| Organization Admin | `org_admin` | Manages users, roles, departments, policies, and integrations within their organization. |
| Department Manager | `dept_manager` | Reviews requests, creates draft policies, approves within department scope and monetary limits. |
| Policy Manager | `policy_manager` | Authors, updates, publishes (subject to SoD), and retires versioned policies. |
| Reviewer | `reviewer` | Evaluates escalated decisions, verifies evidence, approves/rejects within assigned limits. |
| Employee | `employee` | Submits requests via conversational assistant, uploads evidence, answers clarifications, tracks own requests. |
| Auditor | `auditor` | Read-only access to policies, decisions, evidence, analytics, and immutable audit logs. |
| Developer | `developer` | Manages API keys, service accounts, integrations, simulations, and inspects Swagger/developer console. |
| AI Agent / Service Account | `service_account` | Non-human identity restricted to explicit `allowed_tools`, scopes, and budgets. |
| Demo Superuser | `demo_superuser` | Full showcase experience **strictly isolated inside the fictional demo organization (`is_demo = true`)**. Zero access to production orgs or platform admin. |
