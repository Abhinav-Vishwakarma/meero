# ADR-0003: Swagger OpenAPI UI and Fumadocs Public Documentation

- **Status:** Accepted
- **Date:** 2026-12-19

## Context
Meero needs interactive API documentation synchronized with Fastify routes and a searchable public documentation website for users, admins, and developers — without leaking confidential internal engineering docs.

## Decision
1. Use **`@fastify/swagger` + `@fastify/swagger-ui`** (replacing Scalar) to generate OpenAPI 3.1 directly from Zod-validated Fastify route schemas. Gate internal/admin route docs appropriately.
2. Use **Fumadocs** inside `apps/web` for public, searchable guides and API integration references, sourced strictly from a public content directory (`apps/web/content/`), separate from internal `docs/`.

## Consequences
- **Positive:** Single source of truth for API schemas, polished public developer portal, clean security separation.
- **Negative:** Public Fumadocs content must be curated separately from internal architecture/security registers.
