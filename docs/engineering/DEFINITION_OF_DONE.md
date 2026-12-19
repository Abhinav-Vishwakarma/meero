# Definition of Done

A task or phase may be marked `VERIFIED` or `DONE` **only** when every applicable criterion below is satisfied:

- [ ] Acceptance criteria in `PROJECT_TRACKER.md` are met.
- [ ] TypeScript strict type-checking passes (`pnpm typecheck` / `tsc --noEmit`).
- [ ] Linting and dependency-boundary checks pass.
- [ ] Relevant unit, integration, contract, authorization, and adversarial tests pass (actually executed).
- [ ] Runtime Zod validation exists at every introduced trust boundary.
- [ ] Authentication, authorization, ownership, and tenant isolation verified (including negative tests).
- [ ] Error handling uses typed error envelopes; no empty catch blocks; no leaked secrets/stack traces.
- [ ] UI changes reuse AI Elements / shadcn/ui, use Meero semantic tokens (no hardcoded hex/timings), and follow `BRAND_GUIDELINES.md`.
- [ ] UI views implement loading (skeleton), empty, error, and success states.
- [ ] Accessibility verified (WCAG AA contrast, keyboard nav, icons+labels alongside color, `prefers-reduced-motion`).
- [ ] Swagger OpenAPI metadata updated if API routes changed; Fumadocs updated if public guides/API changed.
- [ ] No hardcoded secrets, credentials, or unintended breaking contract changes.
- [ ] `PROJECT_TRACKER.md`, `CURRENT_STATE.md`, `AGENT_HANDOFF.md`, and `PROMPTS.md` updated with actual results.
- [ ] Known limitations, blockers, and suggested Conventional Commit message clearly disclosed.
