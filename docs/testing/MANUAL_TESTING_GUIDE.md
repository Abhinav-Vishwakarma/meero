# Manual Testing Guide

Follow this order from a clean organization:

1. **Setup:** Run steps in [`TEST_ENVIRONMENT.md`](./TEST_ENVIRONMENT.md). Verify `/health/ready` returns `200`.
2. **Data:** Generate CSVs with [`TEST_DATA_GENERATION_PROMPT.md`](./TEST_DATA_GENERATION_PROMPT.md).
3. **Import:** Open `/assistant` → type `/import` → Upload CSVs in order (`departments` → `employees` → `customers` → `transactions` → `vendors` → `invoices` → `expenses` → `approvals` → `exceptions`) → Verify rows in `/records/<type>`.
4. **Policies:** Upload policy `.md`/`.pdf` in `/documents` → click **Approve** → or run `/policy-create` in `/assistant`.
5. **Chat & Citations:** Ask *"What is our refund policy?"* → confirm immediate optimistic send, live `Thinking…` pill, formatted Markdown, and collapsed **`Show references (N)`**.
6. **Slash Workflows:** Run `/refund` and `/expense` in the same conversation → confirm both cards stay visible.
7. **Sidebar & Theme:** Collapse/expand sidebar, toggle dark/light mode, reload page, test `...` **Rename / Copy link / Delete** on a conversation.
8. **Deletes:** Test `Delete` → `Confirm` on a document in `/documents` → confirm live `Deleting…` spinner and clean removal (or `409 POLICY_CONFLICT` on a referenced policy).
9. **Landing Page:** Open `/` → verify full-viewport electric-blue hero and subtle Canvas 2D animated star field.
10. **Challenge API:** Run the `curl` requests in [`HACKATHON_TEST_CASES.md`](./HACKATHON_TEST_CASES.md).

All manual browser steps are currently **`NOT_RUN`** until executed by a human tester.
