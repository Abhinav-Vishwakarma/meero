# Deterministic Policy Evaluation Architecture

Implemented in `packages/decision-engine/` (zero DB, zero Auth, zero LLM dependencies — independently testable).

```mermaid
flowchart TD
  IN["DecisionRequestInput\n(money, dates, claims, evidence, policies, exceptions, registerStatus)"]
  IN --> CV["Claim Verification & Authority Ranking\n(system_ledger=100 > signed_doc=85 > verified_upload=70 > requester_claim=10)"]
  CV --> POL["Active Policy Selection\n(status === 'active' & effective window)"]
  POL --> RULES["Deterministic Rule Checks\n(receipt, exact minor-unit amount, UTC calendar-day window, tenure, vendor bank match)"]
  RULES --> EXC{"Exception Register Status"}
  EXC -->|conflicting| ESC["escalate"]
  EXC -->|unavailable| RI["request_info\n(missingFields: ['exception_register'])"]
  EXC -->|available + valid beneficiary exception| APP["approve"]
  EXC -->|available + no match| DEC{"Rule Outcomes"}
  DEC -->|missing required fact| RI2["request_info"]
  DEC -->|equal-authority conflict| ESC2["escalate"]
  DEC -->|violation| REJ["reject"]
  DEC -->|all passed| APP2["approve"]
  APP & APP2 & REJ & RI & RI2 & ESC & ESC2 --> SIM["Simulated Action Only\n(simulated: true)"]
```

## Exact Minor-Unit & Date Rules
- **Money:** Integer minor units only (`₹5,000.00 = 500000`, `$500.00 = 50000`). No floating-point math.
- **Calendar Days:** Exact UTC day difference between `transactionDate` and `evaluatedAt` (day 14 passes a 14-day window; day 15 exceeds it).
- **Outcomes:** Strictly one of `approve`, `reject`, `request_info`, `escalate`.
