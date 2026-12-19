# Authentication

Meero uses **Clerk** for human user authentication and organization identity, paired with Meero-managed **machine identities (service accounts)** for autonomous AI agents.

## 1. Human Authentication Flow

1. User authenticates via Clerk in `apps/web`.
2. Client sends Clerk session JWT in `Authorization: Bearer <token>` (or secure HTTP-only cookie per Clerk integration) to `apps/api`.
3. `packages/identity` verifies the JWT signature, issuer, expiration (`exp`), `nbf`, and session status against Clerk's JWKS.
4. `packages/identity` resolves the internal `user_id` and active `organization_id` membership from Neon PostgreSQL.
5. Suspended/revoked users or memberships are immediately rejected with `401` / `403`.

## 2. Machine Identities (AI Agents / Service Accounts)

- Each autonomous agent receives a dedicated `service_accounts` record scoped to exactly one `organization_id`.
- Authenticate via high-entropy API keys hashed at rest (never stored in plaintext) or short-lived signed tokens.
- Carry an explicit `allowed_tools` allowlist and expiration date.
- Support instant revocation without rotating human credentials.

## 3. Hackathon Evaluation Endpoint

- Per `docs/product/HACKATHON_SCOPE.md`, the automated deception-challenge evaluation endpoint must **not** add unrequested authentication requirements that break the organizer's test harness. It remains isolated from authenticated platform routes.

## 4. Prohibited Patterns

- Never store JWTs or API keys in `localStorage` or Zustand persisted stores.
- Never trust decoded-but-unverified JWT claims.
- Never use client-supplied `userId` or `organizationId` without verifying membership against the authenticated principal.
- Never log raw `Authorization` headers, cookies, session tokens, or API keys.
