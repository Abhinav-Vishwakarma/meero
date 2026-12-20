# Feature Capabilities Summary

Grounded in repository inspection and executed tests (`@meero/decision-engine` 28/28, `@meero/api` 17/17, `@meero/web` 6/6, Next.js 42/42 build).

| Classification | Count | Examples |
|---|---:|---|
| `WORKING` | 11 | Authentication, Chat Assistant, Slash Commands, AI CSV Prompt Generator, Deterministic Decision Engine, Advanced Controls Shell, Pino Logging, SSE Events, Deduplicated Citations, Landing Page + Star Field, Challenge API |
| `IMPLEMENTED_UNVERIFIED` | 11 | Org Management, Voice Input, Conversation Mgmt, File Attachments, Company Records Hub, CSV Import/Export, Documents, Exception Mgmt, Evidence Verification, Qdrant RAG, Audit Trail |
| `PARTIAL` | 7 | Policy Creation, Policy Editing/Diff, `/refund`, `/expense`, `/payment` backend record auto-hydration, AI Usage Neon persistence |
| `DISABLED` | 2 (routes) | `/demo` (redirects to `/sign-in`), `/simulations` (redirects to `/assistant`) |
| `MISSING` (External) | 1 | Official organizer challenge endpoint contract (`ISS-001`) |
