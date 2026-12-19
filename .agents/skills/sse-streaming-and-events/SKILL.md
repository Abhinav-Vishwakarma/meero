---
name: sse-streaming-and-events
description: Implement typed Server-Sent Events streaming, replay, heartbeat, cancellation, and live UI reconciliation.
---

# SSE Streaming & Events Skill

Follow `AGENTS.md` for global governance.

- **Purpose:** Stream genuine, ordered, persistent runtime execution events from `apps/api` to `apps/web`.
- **When to use:** Working on `packages/events`, `/api/v1/runs/:runId/events`, or the frontend Agent Activity Timeline.
- **When not to use:** Standard request/response CRUD APIs (use `fastify-api-development` + `tanstack-query-integration`).
- **Required context:** `docs/architecture/EVENT_ARCHITECTURE.md`, `docs/design/AGENT_ACTIVITY_UI.md`, `docs/architecture/STATE_MANAGEMENT.md`.
- **Preconditions:** Canonical `ExecutionEvent` schema defined in `packages/contracts`; `execution_events` table ready.
- **Workflow:** (1) Persist milestone events with strictly increasing `sequence_no` per `runId`. (2) Authenticate & verify `request:read` + `organization_id` before opening stream. (3) Support `Last-Event-ID` replay, `15s` heartbeats, and `POST .../cancel`. (4) In frontend, deduplicate by `sequenceNo`, show indeterminate indicator when `progress` is omitted, and invalidate TanStack Query caches on terminal events.
- **Security considerations:** Never stream hidden model reasoning, system prompts, credentials, or unauthorized `resourceRefs`. Never fabricate progress or percentages.
- **Validation requirements:** Tests for ordering, reconnection/replay, duplicate suppression, cancellation, cross-tenant stream denial, and reduced-motion UI.
- **Expected deliverables:** SSE publisher/endpoint, client streaming adapter, activity UI binding, tests.
- **Completion checklist:** Typed schema · Replay + dedupe · Heartbeat · No fake progress · No hidden reasoning · Cache reconciled.
- **Common failure patterns:** Storing token deltas in DB · Missing auth on stream route · Fabricating percentage bars · Memory leaks on client disconnect.
- **References:** `EVENT_ARCHITECTURE.md`, `AGENT_ACTIVITY_UI.md`, `STATE_MANAGEMENT.md`.
