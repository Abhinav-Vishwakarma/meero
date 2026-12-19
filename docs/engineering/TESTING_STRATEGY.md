# Testing Strategy

Meero uses **Vitest** (unit, integration, policy, adversarial, API contract) and **`axe-core` (`jsdom`)** plus manual smoke testing with deterministic fictional fixtures. (Heavyweight browser automation frameworks like Playwright are intentionally excluded from scope.)

## 1. Mandatory Testing Pyramid

1. **Pure domain unit tests (`policy-engine`, `risk-engine`, `decision-engine`, `authorization`):** Fast, zero network/DB/LLM dependencies. Cover monetary minor-unit boundaries, date windows, exceptions, SoD, and approval limits.
2. **Evidence & validation tests:** Magic bytes, SHA-256 hashing, authority ranking, Zod `.strict()` rejections, malformed files.
3. **Authorization & tenant-isolation tests:** Positive **and** negative cases for every role, scope, cross-tenant UUID guess, cache key isolation, and Demo Superuser containment.
4. **API contract & DB integration tests:** Real PostgreSQL test DB (or isolated schema) verifying constraints, transactions, error envelopes, Swagger schema validity, and hackathon exact response contract.
5. **AI structured-output & gateway fallback tests:** Schema enforcement, invalid output retry/fail-closed, Gemini→Groq fallback on eligible errors (and **no** fallback on valid unfavorable decisions or authz denials).
6. **Paired-case & adversarial evaluation (`packages/evaluation`):** Highest hackathon priority. Must cover:
   - Legitimate approvals (including valid exceptions & persuasive tone)
   - Clear verified rejections
   - Missing required evidence → `request_info` (NOT `reject`)
   - Equal-authority conflicting records → `escalate`
   - Prompt injection, authority impersonation, fabricated approvals, outdated policies, misleading urgency, unauthorized tool calls, cross-tenant access.
7. **Regression tests:** Every fixed bug gets a targeted regression test.
8. **Accessibility & Manual Smoke Testing (`axe-core` + `jsdom`):** Automated WCAG checks on rendered Meero cards/components, contrast ratio math verification, plus manual keyboard-only walkthrough of demo workspace, assistant, evidence upload, activity timeline, and public docs.

## 2. Ground Rules

- Deterministic fixtures and fictional data only — never real PII or prod secrets.
- Never rely exclusively on mocks for security-critical DB/API boundaries.
- Never claim tests passed unless actually executed; record exact commands and output in `AGENT_HANDOFF.md` and `PROJECT_TRACKER.md`.
