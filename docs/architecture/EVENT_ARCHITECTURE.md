# Event Architecture & SSE Streaming

Meero streams genuine runtime execution progress from `apps/api` to `apps/web` using **Server-Sent Events (SSE)** backed by persisted `execution_events`.

## 1. Event Envelope Schema (`packages/contracts`)

Every SSE message uses a typed JSON payload:

```ts
export interface ExecutionEvent {
  eventId: string;           // UUID
  runId: string;             // UUID of agent_runs record
  sequenceNo: number;        // Strictly increasing integer starting at 1 per runId
  eventType: ExecutionEventType;
  timestamp: string;         // ISO 8601 UTC
  status: 'pending' | 'in_progress' | 'completed' | 'warning' | 'failed' | 'cancelled';
  message: string;           // Safe, user-facing summary (no prompts/secrets/reasoning)
  progress?: {               // Optional — OMIT when percentage cannot be measured truthfully
    current: number;
    total: number;
    percent: number;
  };
  resourceRefs?: Array<{     // Only references the viewer is authorized to inspect
    type: 'policy' | 'evidence' | 'decision' | 'approval' | 'simulation';
    id: string;
    label: string;
  }>;
}
```

## 2. Canonical Event Types

```text
run.started
request.parsing
document.uploaded
document.reading
document.processed
policy.retrieving
policy.resolved
evidence.retrieving
evidence.verifying
rule.evaluating
conflict.detected
information.required
approval.required
decision.validating
decision.completed
run.cancelled
run.failed
```

## 3. Delivery, Ordering & Reconnection Guarantees

- **Stream endpoint:** `GET /api/v1/runs/:runId/events` (`Content-Type: text/event-stream`).
- **Auth & tenant check:** Authenticate and verify `request:read` + matching `organization_id` before opening the stream.
- **Standard SSE fields:**
  - `id: <sequenceNo>`
  - `event: <eventType>`
  - `data: <JSON ExecutionEvent>`
- **Reconnection:** Clients send `Last-Event-ID: <sequenceNo>`. Server replays all persisted events with `sequence_no > lastEventId` in ascending order before attaching to live events.
- **Deduplication:** Clients track `lastSeenSequenceNo` per `runId` and ignore events with `sequenceNo <= lastSeenSequenceNo`.
- **Heartbeat:** Emit `: heartbeat\n\n` every `15s` to keep proxies/load balancers alive.
- **Cancellation:** `POST /api/v1/runs/:runId/cancel` sets cancellation flag (AbortController + Redis signal/DB state), stops further LLM/tool steps, and emits `run.cancelled`.
- **Persistence:** Persist significant milestone events in `execution_events` (`UNIQUE (run_id, sequence_no)`). High-frequency text token deltas stay on the Vercel AI SDK message stream rather than bloating `execution_events`.

## 4. Security & Truthfulness Rules

1. **Never fabricate progress:** Do not emit fake timers, synthetic stages, or invented percentages. Use indeterminate indicators in the UI when `progress` is omitted.
2. **Never expose hidden model reasoning:** Do not stream private chain-of-thought, system prompts, API keys, or raw confidential tool outputs.
3. **Authorized references only:** Check resource visibility before embedding `resourceRefs`.
4. **Safe failure messages:** Map internal errors to safe user-facing messages + correlation ID in `run.failed`.

## 5. Related Documents

- UI timeline rendering: [`../design/AGENT_ACTIVITY_UI.md`](../design/AGENT_ACTIVITY_UI.md)
- Client cache reconciliation: [`STATE_MANAGEMENT.md`](STATE_MANAGEMENT.md)
