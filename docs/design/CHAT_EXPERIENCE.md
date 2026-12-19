# Conversational Experience (Chat-First, Not Chat-Only)

Meero's employee experience takes visual and interaction inspiration from Google Gemini: calm, spacious, responsive, and grounded in **Vercel AI Elements**.

## 1. Core Principles

- **Chat-first for employees:** Fast natural-language requests, evidence attachments, clarifying questions, and explainable decisions.
- **Not chat-only:** Bulk decision triage, complex policy editing, exception registers, audit logs, and org administration live in structured dashboard pages (`PAGE_REGISTRY.md`).
- **Gemini-inspired polish, restrained glow:** Clean Geist typography, generous whitespace, collapsible conversation sidebar, floating bottom composer with subtle neon cyan/indigo/violet focus border only when active/streaming.

## 2. Supported Typed Message Parts

All messages are persisted and rendered via an **allowlisted typed parts renderer** validated with Zod:

| Part Type | Purpose | Renderer |
|---|---|---|
| `text` | Streaming safe prose/markdown (sanitized, no raw HTML) | AI Elements Message |
| `attachment` | Uploaded evidence file reference, scan status, preview trigger | AI Elements Attachments |
| `clarification_form` | Structured follow-up question(s) for `request_info` | `StructuredRequestForm` (`RHF + Zod`) |
| `policy_citations` | Referenced active policy versions & rule codes | AI Elements Sources + `PolicyEvaluationCard` |
| `evidence_citations` | Verified/contradicted/missing evidence items & authority | AI Elements Sources + `EvidenceVerificationCard` |
| `decision_card` | Final validated decision (`approve`/`reject`/`request_info`/`escalate`) | `DecisionSummaryCard` |
| `approval_status` | Pending/completed human review card | `ApprovalActionCard` |
| `suggested_actions` | Safe clickable next actions (e.g., "Upload missing receipt", "Open details") | AI Elements Suggestions |

## 3. Interaction Rules

- **Zero model-generated executable UI:** The model emits structured JSON matching allowlisted schemas only. Unknown part types render a safe fallback notice.
- **Composer capabilities:** Multi-line auto-grow input, keyboard submit (`Enter` / `Shift+Enter`), drag-and-drop/button attachment upload with progress, stop/cancel active run, retry on failed turn.
- **Conversation management:** Collapsible sidebar with search, thread grouping by date, rename, and new request button.
- **Accessibility:** Keyboard-navigable composer and actions, `aria-live="polite"` for streaming completion and decision updates, proper focus management when opening previews or drawers.
