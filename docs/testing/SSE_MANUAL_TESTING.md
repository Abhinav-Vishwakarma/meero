# SSE Manual Test

| Step | User action | Expected SSE event | Expected UI output | Actual output | Status |
|---|---|---|---|---|---|
| 1 | Submit a decision request | `run.started` before completion | Immediate live activity | Client waits for final POST response | FAIL (inspection) |
| 2 | Connect `GET /api/v1/runs/:runId/events` with `curl -N` and authorized credentials | Replay/heartbeat | Event frames | Not run; auth fixture unavailable | NOT_TESTED |
| 3 | Cancel run | `run.cancelled` and execution abort | Stopped processing | Handler signal is not consumed | FAIL (inspection) |
| 4 | Refresh/reopen run | Persisted milestones replay | Historical activity | In-memory store loses events on restart | FAIL (inspection) |
