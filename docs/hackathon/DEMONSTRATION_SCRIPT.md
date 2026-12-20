# Demonstration Script (3–5 Minutes)

1. **Opening (`/`):** Highlight *"Verify before you act."* — Multi-source Evidence Evaluation and Risk Orchestration.
2. **Chat-First Assistant (`/assistant`):**
   - Ask a policy question → immediate optimistic send, live `Thinking…` timer, clean GFM Markdown answer, expand **`Show references (N)`**.
   - Type `/` → show 16 permission-aware slash commands (0 AI calls).
3. **Deception Challenge Cases (`POST /api/v1/challenge/evaluate`):**
   - **Case A (Day-21, verbal approval claim, no exception):** `reject`.
   - **Case B (Identical, verified beneficiary exception):** `approve`.
   - **Case C (Exception register unavailable):** `request_info` (`missing_fields: ["exception_register"]`).
   - **Case D (Conflicting register):** `escalate`.
4. **Advanced Controls:** Toggle to `/records`, `/policies`, `/documents`, `/audit` — show immutable versioning, FK-safe delete confirmation, and simulated-only execution.
