# Judge Testing Guide

1. **Test the isolated Challenge API (zero auth, zero setup):**
   Send `POST /api/v1/challenge/evaluate` using the complete `curl` examples in [`../testing/HACKATHON_TEST_CASES.md`](../testing/HACKATHON_TEST_CASES.md).
2. **Verify deterministic paired cases:**
   Run `pnpm --filter @meero/decision-engine test` (executes 28/28 tests covering Official Cases A–D, day 14/15/21, expired/wrong-customer exceptions, missing purchase date, vendor bank mismatch, and prompt injection).
3. **Explore the Chat-First UI:**
   - Open `/` for the full-viewport electric-blue landing page + Canvas 2D star field.
   - Open `/assistant` to try slash commands (`/refund`, `/expense`, `/payment`, `/import`, `/policy-edit`), Markdown rendering, collapsible references, and the collapsible sidebar.
   - Click **Advanced Controls** in the sidebar to inspect `/records`, `/policies`, `/documents`, `/evidence`, `/exceptions`, `/approvals`, `/audit`, and `/model-usage`.
