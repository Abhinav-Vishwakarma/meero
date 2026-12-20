# SSE Streaming and Live Activity Audit

- **Date:** 2026-12-20
- **Method:** Source inspection plus API health check. Browser/network timing is `NOT_TESTED`.

```mermaid
sequenceDiagram
  participant UI as Chat UI
  participant API as POST conversation message
  participant Hub as In-memory RunEventHub
  UI->>API: POST message
  API->>Hub: register + publish stages
  API->>API: execute request synchronously
  API-->>UI: completed JSON with events
  Note over UI,API: UI does not open GET /runs/:runId/events
```

## Root cause

The API has a correctly formatted SSE endpoint at `apps/api/src/routes/runs.ts`, and it emits events in `apps/api/src/routes/conversations.ts`. However, `apps/web/src/lib/sse-client.ts` has no production caller. The chat UI awaits the completed message POST, so it only receives events after execution finishes. Further, the run ID needed to open SSE is returned only in that final response. This is a P0 live-activity failure.

## Classification

| Capability | Status | Evidence |
|---|---|---|
| SSE framing, auth, heartbeat, replay | `PARTIAL` | `/runs/:runId/events` sends correct headers/frames and 15-second heartbeat. |
| Live client consumption | `BROKEN` | `streamRunEvents` has no caller; `chat-first-assistant.tsx` waits on `apiFetch`. |
| Events emitted during operation | `PARTIAL` | Conversation route publishes genuine stages, but not attachment-reading/knowledge-query stages in all paths. |
| Persistent cross-restart history | `MISSING` | `RunEventHub` defaults to `InMemoryRunEventStore`; events are not persisted to `execution_events`. |
| Cancellation propagation | `BROKEN` | Cancel aborts a controller, but handlers do not consume its signal. |
| Assistant token streaming | `MISSING` | Chat responder returns complete text; no token stream reaches UI. |

## Proposed repair sequence (approval required)

1. Split request creation from processing: return a run ID immediately, then open SSE before execution starts (or use one streaming response consistently).
2. Wire the existing client parser into the chat state and persist significant events through the database-backed event store.
3. Emit only real stages from actual operations; add explicit safe failure/cancellation states.
4. Pass the cancellation signal through the operation pipeline and add stream/replay/cross-tenant tests.
