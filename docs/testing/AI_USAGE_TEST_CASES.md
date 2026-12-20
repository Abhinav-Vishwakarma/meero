# AI Usage Verification Test Cases

| ID | Action | Expected Generative AI Calls | Status |
|---|---|---|---|
| AI-01 | Open `/` and type `/` in `/assistant` | **0** | `NOT_RUN` (browser) |
| AI-02 | Search `RecordSelector` for customers/employees | **0** | `NOT_RUN` (browser) |
| AI-03 | Generate CSV AI prompt & validate CSV | **0** | `NOT_RUN` (browser) |
| AI-04 | Run `POST /api/v1/challenge/evaluate` | **0** | `PASS` (unit/API) |
| AI-05 | Ask free-text policy question | **1** (+1 embed if Qdrant enabled) | `NOT_RUN` (live) |
| AI-06 | Submit structured `/refund` card | **0** | `NOT_RUN` (browser) |
