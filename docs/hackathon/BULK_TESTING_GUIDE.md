# Judge Bulk Testing Guide

Evaluate **1–100 self-contained JSON cases** against Meero's isolated deterministic decision engine using the **Judge Bulk Evaluation UI**, **Swagger UI**, or **direct REST API**.

> **Note:** Self-contained JSON cases require **no** file uploads, external document URLs, or pre-seeded organization records. Expected decisions are kept separate from `request` and are never sent to the evaluator.

---

## Live URLs

| Resource | URL |
|---|---|
| **Judge Bulk Evaluation UI** | https://web-mu-smoky-99.vercel.app/developer/judge |
| **Main App (Landing Page)** | https://web-mu-smoky-99.vercel.app/ |
| **Swagger UI (Interactive API)** | https://meeroapi-production.up.railway.app/docs |
| **Backend API Base** | https://meeroapi-production.up.railway.app |
| **Public Documentation** | https://web-mu-smoky-99.vercel.app/docs |

---

## Part A — Complete UI Flow (`/developer/judge`)

### 1. Where to Go
You can open **Judge Bulk Evaluation** from any of these entry points:
- Direct link: **[`/developer/judge`](https://web-mu-smoky-99.vercel.app/developer/judge)**
- **Landing Page (`/`):** Click **Bulk Testing** in the top navigation bar.
- **Chat Assistant (`/assistant`):** Click **Bulk Judge Testing** in the left sidebar.

Sign in with your Clerk account (or the isolated judge demo account provided in the submission notes) when prompted so the authenticated bulk queue endpoints can run under your session.

### 2. Build a Test Suite Prompt (**AI Test Generation Prompt Builder** — Left Panel)
This panel builds a strict, schema-compliant prompt locally in your browser (it makes **0** AI calls).

1. **Choose total cases:** Enter a number (`1–100`) or click a preset button: **`10`**, **`25`**, **`50`**, or **`100`**. Presets automatically balance the outcome distribution (`~35% approve / ~35% reject / ~15% request_info / ~15% escalate`).
2. **Adjust expected decision distribution:** Set counts for **Approve**, **Reject**, **Request Info**, and **Escalate** so the sum equals `Total cases`.
3. **Select executable scenarios:** Toggle which rules to test:
   - `Customer refunds` (`customer_refund`)
   - `Employee expenses` (`expense_reimbursement`)
   - `Vendor payments` (`vendor_payment_authorization`)
   - `Tenure eligibility` (`employee_tenure_eligibility`)
   - `Policy exceptions` (`policy_exception_verification`)
   *(Non-executable scenarios such as Leave approval, IT access authorization, and Manager authorization verification are clearly marked and excluded from the isolated evaluator.)*
4. **Pick difficulty:**
   - **`basic`** — straightforward single-rule cases.
   - **`intermediate`** — multi-rule checks (date windows, caps, required evidence).
   - **`advanced`** — conflicting registers, scoped exceptions, retired policies, and persuasive claims.
   - **`mixed`** — balanced blend of all difficulty levels *(recommended)*.
5. **Set paired cases:** Each paired case creates **2 cases** with the **identical `requesterMessage`**, where only the authoritative evidence or `exceptionRegisterStatus` changes the outcome (cannot exceed `totalCases / 2`).
6. **Copy or download the prompt:**
   - Click **Copy prompt** (turns into **Copied!**) and paste it into any AI assistant (Gemini, ChatGPT, Claude, etc.).
   - Click **Download** to save the prompt as a file, or **Reset** to restore defaults.
   - The generated prompt instructs the AI to return **one valid JSON object** first, followed by a **Markdown summary table** (`| # | requestId | category | targetResource | scenario | expected_decision | expected_reason_code |`).

> **Important schema notes**
> - `request.claims` must be an array of strict **objects** (`{ "id": "claim-1", "claimText": "..." }`) or `[]` — never plain strings.
> - Omit `minEmploymentDays` on policies that do not test `employee_tenure_eligibility`.
> - Use `maxDaysSinceTransaction`, `maxAmountMinor`, missing evidence, `vendorBankVerified`, or `exceptionRegisterStatus` (`available | unavailable | conflicting`) to trigger deterministic outcomes.

### 3. Paste or Upload Your Payload (**Bulk payload** — Right Panel)
1. Copy **only the JSON object** (not the trailing Markdown table) from your AI response, or click **Upload JSON** to load a file from [`examples/judge/`](../../examples/judge/).
   - `single-case.json` — Day-21 refund with unsupported manager claim (`reject`).
   - `paired-cases.json` — Official Cases A–D (identical wording, 4 different verified outcomes).
   - `bulk-10-cases.json`, `bulk-25-cases.json`, `bulk-50-cases.json`, `bulk-100-cases.json`.
2. Watch the live inline validation message below the editor — it checks `JudgeBulkPayloadSchema` client-side immediately.
3. Click **Validate** to verify the payload against the backend (`POST /api/v1/judge/bulk/validate`).

### 4. Start Evaluation & Monitor Live Progress
1. Click **Start evaluation** (`POST /api/v1/judge/bulk/evaluate`).
2. The UI queues the job and automatically polls **`GET /api/v1/judge/bulk/:jobId`** every 1 second until status reaches `completed` or `failed`.
3. A **live progress bar** tracks `queued`, `processing`, `completed`, `failed`, and `timedOut` counts in real time.

### 5. Review & Export Results
Once finished (and as cases complete), the **Results** table displays for every case:
- `caseId` and summary (`category · actionType · targetResource`)
- Status badge (`completed`, `failed`, `timed_out`)
- Actual **decision**, **reason_code**, **evidence_ids**, **missing_fields**, and **explanation**
- **Expected vs. Actual** `pass` indicator and per-case latency (`ms`)
- **Download CSV** / **Download JSON** buttons to export the full evaluation report for submission review.

---

## Part B — Swagger UI Flow (No Terminal Required)

1. Open **https://meeroapi-production.up.railway.app/docs**.
2. Expand **`POST /api/v1/challenge/evaluate`**.
3. Click **Try it out**.
4. Paste the contents of [`examples/judge/single-case.json`](../../examples/judge/single-case.json).
5. Click **Execute** and inspect the returned JSON response (`case_id`, `decision`, `reason_code`, `evidence_ids`, `missing_fields`, `explanation`, `simulated: true`).

---

## Part C — Direct Single-Case API (No Auth Required)

### `curl`
```bash
curl -X POST https://meeroapi-production.up.railway.app/api/v1/challenge/evaluate \
  -H "Content-Type: application/json" \
  -d @examples/judge/single-case.json
```

### JavaScript (`fetch`)
```javascript
const res = await fetch(
  'https://meeroapi-production.up.railway.app/api/v1/challenge/evaluate',
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload), // see examples/judge/single-case.json
  },
);
const result = await res.json();
console.log(result);
```

### Node.js (`node:fs` + `fetch`)
```javascript
import { readFileSync } from 'node:fs';

const payload = JSON.parse(readFileSync('./examples/judge/single-case.json', 'utf8'));
const res = await fetch(
  'https://meeroapi-production.up.railway.app/api/v1/challenge/evaluate',
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  },
);
if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
console.log(await res.json());
```

### Python (`requests`)
```python
import json, requests

with open("examples/judge/single-case.json", "r", encoding="utf-8") as f:
    payload = json.load(f)

res = requests.post(
    "https://meeroapi-production.up.railway.app/api/v1/challenge/evaluate",
    json=payload,
    timeout=30,
)
res.raise_for_status()
print(json.dumps(res.json(), indent=2))
```

Expected response shape (`ChallengeEvaluateOutputSchema`):
```json
{
  "case_id": "40000000-0000-4000-8000-000000000001",
  "decision": "reject",
  "reason_code": "REFUND_WINDOW_EXCEEDED",
  "evidence_ids": [
    "11111111-1111-4111-8111-111111110001",
    "22222222-2222-4222-8222-222222220001"
  ],
  "missing_fields": [],
  "explanation": "Request violates an active policy rule without a valid approved exception.",
  "simulated": true
}
```

---

## Recommended 100-Case Distribution

| Outcome | Count | Scenarios Covered |
|---|---:|---|
| `approve` | 35 | Day-10/14 refunds, verified beneficiary exceptions, compliant expenses, verified vendor payments |
| `reject` | 35 | Day-15/21 refunds without exception, expired/wrong-customer waivers, unauthorized claims, unverified vendor bank changes, insufficient tenure |
| `request_info` | 15 | Unavailable exception register, missing purchase date, missing required receipt, pending scan status |
| `escalate` | 15 | Conflicting authoritative exception or evidence records requiring human review |

---

## Rate & Latency Guidance

- Pure deterministic `POST /api/v1/challenge/evaluate` and `/api/v1/judge/bulk/evaluate` calls require **0 generative AI calls** and complete in milliseconds per case.
- Bulk jobs persist status and results in Redis (Upstash in production / Docker Redis locally) and execute up to **100 independent cases** per job.
- `JudgeBulkPayloadSchema` enforces unique `requestId` values within every bulk payload.
