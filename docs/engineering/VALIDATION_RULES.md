# Validation Rules

Meero validates data at **every trust boundary** using **Zod** and shared contracts in `packages/contracts`.

## 1. Mandatory Validation Boundaries

- Environment variables at process startup (fail fast with clear variable names, never print secret values).
- HTTP headers (`X-Request-Id`, `Idempotency-Key`, `Last-Event-ID`).
- Route parameters, query parameters, request bodies, and response schemas.
- Clerk authentication claims and resolved organization membership.
- Database write inputs (paired with PostgreSQL `NOT NULL`, `UNIQUE`, `FK`, and `CHECK` constraints).
- External API responses and webhook signatures + payloads.
- File upload metadata **and** actual magic bytes / size / content bounds.
- AI model outputs (structured JSON), tool arguments, and tool results.
- Policy definitions, workflow definitions, evidence references, and final decisions.

## 2. Schema Constraints

- **Strings:** Explicit `min`/`max` length, trimmed where appropriate, UUID/regex formats for IDs.
- **Numbers & Money:** Bounded integers for counts/limits. **Always integer minor units (`BigInt`/`number` safe int) + ISO 4217 currency code for money — never floating-point arithmetic.**
- **Dates:** ISO 8601 UTC strings; validate `expiresAt > startsAt` and effective date ranges.
- **Arrays & Objects:** Explicit `max()` item counts and nesting limits to prevent DoS payloads.
- **Unknown fields:** Use `.strict()` on security-sensitive inputs (auth, policy rules, financial requests, tool args) and handle unknown fields explicitly per contract.
- **Cross-field invariants:** Use `.superRefine()` / `.refine()` for domain relationships (e.g., exception requires justification + expiration).
