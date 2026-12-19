# PROMPTS.md — AI-Assisted Development Log

This file is a genuine, chronological record of AI-assisted development for **Meero** (**M**ulti-source **E**vidence **E**valuation and **R**isk **O**rchestration).

## Rules

- Record only genuine prompts, approaches, feedback, and **actual** test/verification outcomes.
- Never fabricate historical prompts or development activities.
- Never include credentials, API keys, private records, or sensitive personal data.
- Clearly disclose any pre-built components, UI registries, or starter templates used.

---

## Entry 001 — Phase 0: Engineering Foundation and Agent Governance

- **Date:** 2026-12-19
- **Task:** `MEERO-001` — Establish repository documentation, agent governance, skills, rules, branding, and tracking foundation.
- **Prompt / Instruction Summary:** Act as principal software architect, senior security engineer, UX engineer, database architect, and engineering manager. Inspect the fresh repository and establish a comprehensive, practical engineering foundation for **Meero** (renamed from initial draft name) with Gemini primary + Groq fallback AI gateway, Fumadocs public documentation, Swagger/OpenAPI (`@fastify/swagger` + `@fastify/swagger-ui`), Gemini-inspired design system using Vercel AI Elements, finalized color tokens and Geist typography, TanStack Query + Zustand separation, Clerk + scoped RBAC, Neon/Drizzle, Upstash Redis, Blomp S3, strict validation, AI security threat model, reusable skills, Cursor rules, and project tracking. Do not implement business features yet.
- **Initial Approach:**
  1. Inspected `C:\meero` — confirmed empty Git repository on branch `main` with remote `origin` (`github.com/Abhinav-Vishwakarma/meero.git`) and no existing commits or code.
  2. Applied all override requirements cleanly from the start: **Meero** identity everywhere, **Swagger** replacing Scalar, **Fumadocs** for public docs, **Google Gemini + Groq** model gateway, and finalized branding tokens/UX rules.
  3. Structured single-source-of-truth docs under `docs/{architecture,security,design,engineering,product,tracking,adr}/`, root `AGENTS.md` / `README.md` / `PROMPTS.md`, `.cursor/rules/*.mdc`, `.agents/skills/*/SKILL.md`, `assets/brand/*.svg`, and `scripts/README.md`.
- **Problems Discovered:**
  - The initial specification contained conflicting items overridden by later sections (project name, Scalar vs. Swagger, missing Fumadocs, single model provider vs. Gemini+Groq fallback, incomplete branding tokens). Resolved by enforcing the override sections across every file and documenting ADRs for traceability.
  - Because no `package.json`, TypeScript config, or source code exists yet, build/lint/test commands cannot be executed in Phase 0. Explicitly recorded as pending in `PROJECT_TRACKER.md` and `CURRENT_STATE.md`.
- **Human Feedback:** Pending user review of Phase 0 foundation.
- **Revised Approach:** N/A (initial foundation pass).
- **Tests and Actual Results:**
  - No application build/test scripts exist yet.
  - Performed automated consistency grep checks verifying zero stray legacy brand references, zero stray Scalar references, valid relative markdown references, and presence of all required files. (See Phase 0 completion report for exact output.)
- **Final Changes:** Created governance, architecture, security, design, engineering, product, tracking, ADR, Cursor rules, 22 reusable skills, and minimal SVG brand assets. Zero business features implemented.
- **Pre-built Components Disclosed:** None used in Phase 0 (future phases will disclose shadcn/ui, Vercel AI Elements, Fumadocs, Lucide React, etc.).
- **Known Limitations:** Monorepo scaffolding (`package.json`, `turbo.json`, `tsconfig.json`), automated dependency-boundary checks, CI workflows, and application code are intentionally deferred to Phase 1+.
