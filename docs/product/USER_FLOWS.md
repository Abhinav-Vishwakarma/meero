# Core User Flows

## 1. Employee Request & Verification Flow (P0)
1. Employee opens `/assistant` (or `/demo`).
2. Submits natural-language request and optionally attaches evidence (invoice, receipt, approval email).
3. Meero streams real-time SSE `execution_events` in the expandable Agent Activity Timeline (`request.parsing` → `policy.retrieving` → `evidence.verifying` → `rule.evaluating` → `decision.validating`).
4. Outcome renders as a typed `DecisionSummaryCard`:
   - `approve`: Rationale, cited policy/evidence versions, simulated action receipt.
   - `request_info`: Inline `StructuredRequestForm` or attachment CTA to supply missing evidence (never auto-rejected).
   - `escalate`: Clearly marked for human review with detected conflict or limit exceeded.
   - `reject`: Verified policy violation with cited rule code and authoritative evidence.
5. Run completes; TanStack Query invalidates `requests`, `decisions`, and `conversations`.

## 2. Human Approval / Escalation Flow (P1)
1. Manager/Reviewer opens `/approvals` (or `/decisions/[id]`).
2. Inspects claim vs. authoritative evidence, rule evaluations, conflicts, and policy version.
3. Confirms separation of duties (`requesterId !== approverId`) and approval limit.
4. Submits `approve`, `reject`, `request_info`, or `override` with required justification.
5. Decision and immutable `audit_events` record update; no optimistic UI mutation until server confirms.

## 3. Policy Lifecycle Flow (P1)
1. Policy Manager creates draft policy in `/policies/[id]/edit` using structured `RHF + Zod` rules.
2. Tests draft in `/simulations` against fictional cases.
3. Publishes immutable `policy_version` (SoD enforced where required).
4. Active Redis policy cache invalidates automatically; subsequent runs pin the new version ID.

## 4. Isolated Demo Workspace Flow (P0)
1. Visitor/evaluator launches `/demo` inside the isolated `is_demo = true` org.
2. Picks a built-in scenario preset (legitimate approval, missing receipt, equal-authority conflict, prompt injection, fabricated approval) or submits custom input.
3. Optionally switches demo role to inspect Employee vs. Manager vs. Auditor perspectives.
4. All actions remain strictly simulated; zero production data touched.
