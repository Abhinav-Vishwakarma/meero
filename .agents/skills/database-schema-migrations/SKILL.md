---
name: database-schema-migrations
description: Design and evolve Neon PostgreSQL schemas and Drizzle ORM migrations safely with tenant isolation.
---

# Database Schema & Migrations Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Create cohesive, constrained, tenant-scoped Drizzle schemas and safe additive migrations.
- **When to use:** Adding tables, columns, indexes, constraints, or migrations in `packages/database`.
- **When not to use:** Ephemeral caching/locks (use Upstash Redis).
- **Required context:** `docs/architecture/DATA_MODEL.md`, `docs/security/TENANT_ISOLATION.md`, `docs/engineering/VALIDATION_RULES.md`.
- **Preconditions:** Confirm owning module in `MODULE_BOUNDARIES.md`; verify no duplicate table exists.
- **Workflow:** (1) Define Drizzle schema with `organization_id` FK, `created_at`/`updated_at`, unique/check constraints, and composite indexes leading with `organization_id`. (2) Use `BIGINT` minor units + currency for money. (3) Generate migration via Drizzle Kit and inspect SQL. (4) Expose tenant-scoped repository functions requiring `organizationId`. (5) Test constraints & cross-tenant isolation on real test DB.
- **Security considerations:** Parameterized queries only; immutable append-only audits/versions; **never** run destructive migrations (`DROP`, `TRUNCATE`) without explicit user approval.
- **Validation requirements:** Migration applies cleanly; rollback/expand-contract safety reviewed; integration + negative tenant tests pass.
- **Expected deliverables:** Schema, SQL migration, scoped repository, integration tests, updated `DATA_MODEL.md`.
- **Completion checklist:** FKs & CHECKs present · Money in minor units · Tenant scoped · No destructive SQL · Tested on real DB.
- **Common failure patterns:** Float money columns · Missing `organization_id` index · Hard-deleting audit/policy versions · Skipping SQL review.
- **References:** `DATA_MODEL.md`, `TENANT_ISOLATION.md`.
