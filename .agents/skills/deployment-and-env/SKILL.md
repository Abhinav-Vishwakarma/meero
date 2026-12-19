---
name: deployment-and-env
description: Configure GitHub Actions CI/CD, AWS Amplify Hosting, Railway, Neon, Upstash, Blomp, and validated env vars.
---

# Deployment & Environment Configuration Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Keep builds, CI checks, environment variables, and deployments repeatable, secure, and verified.
- **When to use:** Setting up or updating `.github/workflows/`, `apps/web` Amplify config, `apps/api` Railway config, `.env.example`, or startup env validation.
- **When not to use:** Application feature logic.
- **Required context:** `docs/engineering/DEPLOYMENT.md`, `docs/security/DATA_PROTECTION.md`, `docs/security/FILE_SECURITY.md`.
- **Preconditions:** Target environment and required variables confirmed; no secrets staged in Git.
- **Workflow:** (1) Add new env vars to Zod startup schema + `.env.example` (placeholders only). (2) Keep CI gates ordered: frozen install → boundary check → typecheck/lint → tests (incl. `axe-core`) → builds. (3) Verify `HACKATHON_SIMULATION_ONLY=true` where required. (4) Verify health checks (`/health/live`, `/health/ready`) leak zero sensitive details. (5) Protect internal Swagger routes and exclude internal `docs/` from public docs build.
- **Security considerations:** Never commit `.env`, API keys, or real tokens. Use platform secret stores (Amplify/Railway/GitHub Secrets). Never auto-push without explicit user approval.
- **Validation requirements:** Validate builds locally and confirm CI workflow YAML syntax; smoke-test deployed health & core flows.
- **Expected deliverables:** Validated env schemas, `.env.example`, CI/CD config, updated `DEPLOYMENT.md` & `CURRENT_STATE.md`.
- **Completion checklist:** Zero committed secrets · Startup fail-fast Zod check · Internal docs excluded · Health checks clean.
- **Common failure patterns:** Hardcoded fallback API keys · Missing `BLOMP_FORCE_PATH_STYLE=true` · Exposing admin Swagger in prod.
- **References:** `DEPLOYMENT.md`, `DATA_PROTECTION.md`, `FILE_SECURITY.md`.
