# UI Flow Registry

Defines primary end-to-end user task flows across Meero's public, employee, governance, and observability surfaces.

## Flow 1 — Public Discovery → Interactive Demo → App Launch
1. Unauthenticated visitor lands on `/` (`PublicShell`, Galxe-inspired hero & aurora).
2. Scrolls through animated request-to-decision pipeline, bento SVG grid, and real-world use cases.
3. Interacts with the **fictional decision demo** and **paired-case showcase** (zero real backend data).
4. Clicks **Try Live Demo** (`/demo`) or **Launch App** (`/assistant`).

## Flow 2 — Employee Request → Evidence Upload → Real SSE Activity → Outcome
1. User opens `/assistant` (`ConversationalShell`, Gemini-inspired welcome).
2. Picks a scenario suggestion or types a multiline request + attaches evidence file(s).
3. Client validates file metadata locally and posts request to `POST /api/v1/decisions/evaluate`.
4. Opens real SSE stream `GET /api/v1/runs/:runId/events` (with `Last-Event-ID` replay, `sequenceNo` dedupe, cancel button).
5. `AgentActivityTimeline` shows genuine stages (`run.started`, `evidence.verifying`, `rule.evaluating`, `decision.validating`, `decision.completed`) and active model/fallback info (never hidden reasoning or fake progress).
6. Renders unified `DecisionSummaryCard`:
   - `approve`: Rationale, pinned version IDs, simulated receipt.
   - `request_info`: Inline structured clarification form / evidence attachment CTA.
   - `escalate`: Clearly highlights conflict or deception signal requiring human review.
   - `reject`: Cites active policy rule code and authoritative evidence.

## Flow 3 — Human Reviewer Approval & Separation of Duties (P1)
1. Manager/Reviewer opens `/approvals` → selects item → inspects slide-over detail drawer.
2. Reviews claims vs. authoritative evidence, rule outcomes, and policy version.
3. Backend enforces SoD (`requesterId !== approverId`) and integer minor-unit approval limits.
4. Submits `approve` / `reject` / `request_info` with mandatory justification; TanStack Query invalidates `approvals`, `decisions`, and `requests` (no optimistic updates).

## Flow 4 — Policy Lifecycle & Simulation Lab (P1)
1. Policy Manager opens `/policies` → creates/edits draft in `/policies/[id]/edit` using Zod-validated structured rules.
2. Tests draft in `/simulations` against paired fictional scenarios.
3. Publishes immutable `policy_version`; Redis policy cache invalidates automatically.

## Flow 5 — Model Health, Quota & Fallback Observability (P1)
1. Auditor/Developer/Admin opens `/model-usage`.
2. Views live aggregate snapshots from `GET /api/v1/metrics` (`audit:read` required): 5-model priority chain availability, circuit state (`closed`/`open`/`half_open`), remaining RPM/RPD/TPM/TPD quotas, latency, and fallback counts — zero secrets or prompts exposed.
