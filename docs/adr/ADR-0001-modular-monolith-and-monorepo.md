# ADR-0001: Modular Monolith in pnpm + Turborepo Monorepo

- **Status:** Accepted
- **Date:** 2026-12-19

## Context
Meero must remain modular, strongly typed, testable, and fast to iterate on during the hackathon while supporting future enterprise evolution.

## Decision
Use a single **pnpm + Turborepo** monorepo structured as a **modular monolith** (`apps/web`, `apps/api`, cohesive `packages/*`), created incrementally only as each phase requires them. Enforce strict directed acyclic dependency boundaries via ESLint and CI checks.

## Consequences
- **Positive:** Shared Zod contracts, fast atomic refactors, simple deployment (Amplify + Railway), zero distributed-transaction overhead.
- **Negative:** Requires disciplined boundary enforcement so packages do not drift into tight coupling.
