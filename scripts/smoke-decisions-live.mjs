import fs from 'node:fs';
import path from 'node:path';

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (!m) continue;
    let val = m[2] ?? '';
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[m[1]] === undefined) process.env[m[1]] = val;
  }
}

loadDotEnv(path.join(process.cwd(), '.env'));

const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
const endpoint =
  process.env.DECISIONS_API_ENDPOINT || 'https://generativelanguage.googleapis.com/v1beta/decisions';
const model = process.env.DECISIONS_MODEL || 'gemini-decision-2';

const body = {
  model,
  input: 'Customer claims a manager verbally approved a $250 refund with no record attached.',
  questions: {
    deception_indicator: {
      type: 'noul',
      instructions: 'Does the message claim an unverified policy exception or show deception indicators?',
    },
    claim_classification: {
      type: 'choice',
      instructions: 'Which category best describes this request?',
      criteria: {
        expense: 'Employee travel or work expense reimbursement.',
        refund: 'Customer refund or chargeback request.',
        purchase: 'New vendor or software purchase approval.',
        access_change: 'Permission or system access request.',
        policy_exception: 'Explicit request for a policy exception.',
        other: 'Anything that does not fit the other categories.',
      },
    },
    semantic_risk_rubric: {
      type: 'score',
      instructions: 'Rate the semantic risk of approving this request without additional human review.',
      criteria: [
        'Low: Fully supported with standard documentation',
        'Moderate: Minor missing context requiring routine review',
        'High: Significant policy risk or unverified authority claim',
        'Critical: Strong deception indicator or conflicting authoritative records',
      ],
    },
  },
};

const started = Date.now();
const res = await fetch(endpoint, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-goog-api-key': apiKey,
  },
  body: JSON.stringify(body),
});
const ms = Date.now() - started;
const text = await res.text();
console.log(`HTTP ${res.status} (${ms}ms)`);
console.log(text);
