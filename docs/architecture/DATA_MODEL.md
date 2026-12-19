# Data Model & Storage Specification

Neon PostgreSQL (accessed via **Drizzle ORM**) is the authoritative source of truth for Meero. Upstash Redis holds only ephemeral cache, rate limits, and locks. Blomp S3 holds private binary evidence objects.

## 1. Core Relational Conventions

- **Primary keys:** UUID v4 (or UUID v7 for time-ordered append-only logs).
- **Tenant scoping:** Every tenant-owned table includes `organization_id UUID NOT NULL REFERENCES organizations(id)`.
- **Timestamps:** `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`.
- **Soft deletion / archival:** Policies, evidence versions, decisions, and audit events are **immutable or versioned** — never hard-deleted via standard application flows.
- **Monetary values:** Always store integer minor units (`amount_minor BIGINT NOT NULL`) + ISO 4217 `currency_code CHAR(3) NOT NULL`. Never use `FLOAT`/`REAL`/`DOUBLE PRECISION` for money or limits.
- **Enums & invariants:** Mirror Zod enums in `packages/contracts` with PostgreSQL `CHECK` constraints or enums, plus composite foreign keys where tenant consistency matters.
- **Naming:** `snake_case` tables and columns in SQL; camelCase properties in Drizzle/TypeScript.

## 2. Core Entities by Module

### Identity, Organizations & Authorization
- `organizations` — `id`, `slug` (unique), `name`, `is_demo` (boolean, marks isolated hackathon demo org), `status`, `settings_json`.
- `departments` — `id`, `organization_id`, `parent_department_id` (nullable FK), `name`, `slug` (unique per org).
- `users` — `id`, `clerk_user_id` (unique), `email`, `display_name`, `status`.
- `memberships` — `id`, `organization_id`, `user_id`, `department_id` (nullable), `status`. Unique `(organization_id, user_id)`.
- `service_accounts` — `id`, `organization_id`, `name`, `client_key_hash`, `allowed_tools` (jsonb allowlist), `status`, `expires_at`.
- `role_assignments` — `id`, `organization_id`, `principal_type` (`user`|`service_account`), `principal_id`, `role_key`, `scope_type` (`org`|`department`|`resource`), `scope_id`, `approval_limit_minor`, `currency_code`, `granted_by`, `revoked_at`.
- `delegations` — `id`, `organization_id`, `delegator_id`, `delegate_id`, `permissions` (jsonb), `max_amount_minor`, `currency_code`, `starts_at`, `expires_at` (`CHECK expires_at > starts_at`), `revoked_at`.
- `privilege_audit_events` — append-only log of role grants, revocations, delegations, and overrides.

### Policies & Rules
- `policies` — `id`, `organization_id`, `department_id` (nullable), `code` (unique per org), `title`, `category`, `status` (`draft`|`active`|`retired`), `active_version_id`.
- `policy_versions` — `id`, `organization_id`, `policy_id`, `version_number`, `effective_from`, `effective_to`, `content_markdown`, `rules_json` (validated against policy Zod schema), `authority_level`, `published_by`, `published_at`. Immutable once published.
- `policy_rules` — normalized deterministic rules referencing `policy_version_id` for fast querying and indexing.

### Conversations & Evidence
- `conversations` — `id`, `organization_id`, `owner_user_id`, `title`, `status`, `is_demo`.
- `messages` — `id`, `organization_id`, `conversation_id`, `role` (`user`|`assistant`|`system`), `parts_json` (typed allowlisted message parts, no arbitrary HTML), `request_id` (nullable).
- `evidence_items` — `id`, `organization_id`, `owner_id`, `department_id` (nullable), `source_type` (`upload`|`system_record`|`email`|`api`|`attestation`), `authority_level`, `status` (`pending`|`verified`|`rejected`|`quarantined`|`superseded`), `current_version_id`.
- `evidence_versions` — `id`, `organization_id`, `evidence_item_id`, `version_number`, `object_key` (tenant-scoped Blomp key), `original_filename` (sanitized), `mime_type`, `byte_size`, `sha256_hash`, `scan_status`, `extracted_data_json`, `uploaded_by`. Immutable.
- `claims` — `id`, `organization_id`, `agent_run_id`, `claim_text`, `claim_type`, `source_ref`, `verification_status` (`unverified`|`supported`|`contradicted`|`missing_evidence`).

### Runtime Agent Runs, Decisions & Approvals
- `agent_runs` — `id`, `organization_id`, `correlation_id` (unique), `conversation_id` (nullable), `actor_type`, `actor_id`, `action_type`, `resource_ref`, `status`, `current_stage`, `started_at`, `completed_at`, `duration_ms`, `retry_count`, `failure_category`, `prompt_version`, `model_provider`, `model_name`, `is_demo`.
- `execution_events` — `id`, `organization_id`, `run_id`, `sequence_no` (unique per `run_id`), `event_type`, `status`, `safe_message`, `progress_percent` (nullable), `resource_refs_json`, `created_at`.
- `tool_calls` — `id`, `organization_id`, `run_id`, `tool_name`, `authz_status`, `args_redacted_json`, `result_status`, `duration_ms`, `error_code`.
- `model_usage` — `id`, `organization_id`, `run_id`, `provider` (`gemini`|`groq`), `model_name`, `is_fallback`, `input_tokens`, `output_tokens`, `estimated_cost_microusd`, `latency_ms`, `status`.
- `policy_evaluations` — `id`, `organization_id`, `run_id`, `policy_version_id`, `rule_code`, `outcome` (`pass`|`fail`|`not_applicable`|`needs_info`|`conflict`), `reason_code`, `evidence_refs_json`.
- `risk_assessments` — `id`, `organization_id`, `run_id`, `conflicts_json`, `missing_evidence_json`, `risk_level` (`low`|`medium`|`high`|`critical`), `summary`.
- `decisions` — `id`, `organization_id`, `run_id`, `decision` (`approve`|`reject`|`request_info`|`escalate`), `reason_summary`, `policy_version_ids_json`, `evidence_version_ids_json`, `is_final`, `decided_at`, `decided_by_type` (`system`|`human`), `decided_by_id`.
- `approval_requests` — `id`, `organization_id`, `decision_id`, `required_role`, `required_scope`, `assigned_to_id` (nullable), `status` (`pending`|`approved`|`rejected`|`expired`|`cancelled`), `expires_at`.
- `approval_actions` — `id`, `organization_id`, `approval_request_id`, `actor_id`, `action` (`approve`|`reject`|`override`|`delegate`|`request_info`), `justification`, `created_at`.
- `simulated_actions` — `id`, `organization_id`, `decision_id`, `action_type`, `target_resource`, `payload_redacted_json`, `simulation_status`, `executed_at`.

### Audit & Compliance
- `audit_events` — append-only, immutable: `id`, `organization_id`, `correlation_id`, `actor_type`, `actor_id`, `action`, `resource_type`, `resource_id`, `outcome`, `metadata_redacted_json`, `created_at`.

## 3. Indexing & Performance Strategy

- Composite indexes leading with `organization_id` on every tenant-scoped lookup (e.g., `(organization_id, status, created_at DESC)`).
- Unique `(run_id, sequence_no)` on `execution_events` for idempotent SSE replay.
- Unique `(organization_id, code)` on `policies`.
- Index `agent_runs(correlation_id)` and `audit_events(organization_id, resource_type, resource_id)`.
- Use cursor pagination on append-only tables (`audit_events`, `execution_events`, `messages`).

## 4. Migration Rules

1. Generate migrations via Drizzle Kit inside `packages/database`.
2. Review SQL before committing — verify FKs, constraints, indexes, and tenant scoping.
3. Prefer additive expand-and-contract migrations over destructive alterations.
4. **Never** run destructive migrations (`DROP TABLE`, `DROP COLUMN`, `TRUNCATE`) without explicit user approval.
5. Maintain seed script exclusively with fictional demo data for the isolated demo organization.

## 5. Related Documents

- Tenant isolation & RLS: [`../security/TENANT_ISOLATION.md`](../security/TENANT_ISOLATION.md)
- Data retention & redaction: [`../security/DATA_PROTECTION.md`](../security/DATA_PROTECTION.md)
- File storage layout: [`../security/FILE_SECURITY.md`](../security/FILE_SECURITY.md)
