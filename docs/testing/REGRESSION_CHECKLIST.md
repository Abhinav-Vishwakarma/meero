# Regression Checklist

- [ ] `node scripts/check-boundaries.mjs` passes (0 cycles)
- [ ] `node scripts/check-docs-links.mjs` passes (0 legacy brand refs)
- [ ] `pnpm run typecheck` passes (15/15 packages)
- [ ] `pnpm run lint` passes (0 errors)
- [ ] `pnpm run test` passes (28/28 Turbo tasks)
- [ ] Clean `pnpm --filter @meero/web build` passes (42/42 routes)
- [ ] `/demo` redirects to `/sign-in`; `/simulations` redirects to `/assistant`
- [ ] `POST /api/v1/challenge/evaluate` Cases A–D pass with `simulated: true`
- [ ] Dark & light themes persist across reload in both shells
- [ ] FK-safe `DELETE` on documents shows live `Deleting…` spinner
