# Agent Activity & Execution Timeline UI

The Agent Activity UI renders **actual runtime SSE events** (`docs/architecture/EVENT_ARCHITECTURE.md`) inside an expandable, calm, Gemini-inspired timeline built with Vercel AI Elements task/activity primitives and Motion.

## 1. Visual Design

- **Collapsed header (default once done or compact):** Subtle animated Meero monogram + active stage label (e.g., *"Evaluating policy rules…"*) + elapsed duration + expand/collapse chevron.
- **Expanded timeline:** Vertical list ordered strictly by `sequenceNo`. Each row shows:
  - Status icon (spinner/indeterminate pulse for `in_progress`, green check for `completed`, amber alert for `warning`, violet flag for `approval.required` / `escalate`, red X for `failed`).
  - Safe user-facing `message`.
  - Relative timestamp / duration.
  - Authorized clickable `resourceRefs` pills (e.g., `Policy POL-EXP-004 v2`, `Invoice #INV-1042`).
- **Active glow:** Apply subtle cyan → indigo → violet border/gradient pulse **only** while `run.status === 'in_progress'`. Settle immediately to calm neutral styling when completed.

## 2. Truthfulness & Security Rules

1. **Zero fabricated events:** Render only events received from `/api/v1/runs/:runId/events` or persisted `execution_events`.
2. **No fake percentages:** If `event.progress` is absent, render an **indeterminate** indicator — never invent a progress bar percentage.
3. **No hidden reasoning:** Never display raw chain-of-thought, system prompts, API keys, or unredacted tool payloads.
4. **Reconnection & dedupe:** Show a calm *"Reconnecting…"* indicator if the SSE stream drops; resume from `Last-Event-ID` and deduplicate by `sequenceNo`.
5. **Cancellation & error states:** Show clear cancelled/failed state with safe message, correlation ID (copyable in `Geist Mono`), and retry action where appropriate.
6. **Reduced motion:** Replace spinning/pulsing effects with static status icons/labels under `prefers-reduced-motion`.
