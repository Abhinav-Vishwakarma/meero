# Submission Readiness Checklist

- [x] `node scripts/check-boundaries.mjs` — 15 packages, 0 cycles
- [x] `node scripts/check-docs-links.mjs` — 0 legacy brand refs
- [x] `pnpm run typecheck` — 15/15 packages PASS
- [x] `pnpm run lint` — 0 errors
- [x] `pnpm --filter @meero/decision-engine test` — 28/28 PASS
- [x] `pnpm --filter @meero/api test` — 17/17 PASS (incl. Challenge Cases A–D)
- [x] `pnpm --filter @meero/web test` — 6/6 PASS
- [x] Clean `apps/web` production build — 42/42 Next.js routes PASS
- [x] Public `/demo` & `/simulations` UI disabled; isolated API preserved
- [x] `HACKATHON_SIMULATION_ONLY=true` enforced
- [ ] Confirm `ISS-001` if organizer publishes final endpoint spec
- [ ] Start Qdrant (`docker compose up -d qdrant`) & run `verify-qdrant-rag-live.mjs`
- [ ] Final manual browser walkthrough & cloud deploy (Vercel / Railway)
