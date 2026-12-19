import fs from 'node:fs';
import path from 'node:path';

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (!match) continue;
    const key = match[1];
    let val = match[2] ?? '';
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

function isRealKey(val) {
  if (!val) return false;
  return !/placeholder|your_|example|dummy/i.test(val);
}

loadDotEnv(path.join(process.cwd(), '.env'));

const geminiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
const groqKey = process.env.GROQ_API_KEY;
const decisionsEndpoint =
  process.env.DECISIONS_API_ENDPOINT || 'https://generativelanguage.googleapis.com/v1beta/decisions';
const decisionsModel = process.env.DECISIONS_MODEL || 'gemini-decision-2';

console.log('=== Env Check (values never printed) ===');
console.log(`GOOGLE_GENERATIVE_AI_API_KEY: ${isRealKey(geminiKey) ? 'SET' : 'MISSING_OR_PLACEHOLDER'}`);
console.log(`GROQ_API_KEY: ${isRealKey(groqKey) ? 'SET' : 'MISSING_OR_PLACEHOLDER'}`);
console.log(`ENABLE_DECISIONS_API: ${process.env.ENABLE_DECISIONS_API ?? 'unset'}`);
console.log(`DECISIONS_MODEL: ${decisionsModel}`);

async function probeGeminiModel(modelId) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent`;
  const started = Date.now();
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': geminiKey,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: 'Reply with OK' }] }],
      generationConfig: { maxOutputTokens: 8 },
    }),
  });
  const ms = Date.now() - started;
  if (!res.ok) {
    const body = await res.text();
    console.log(`[FAIL] gemini/${modelId} -> HTTP ${res.status} (${ms}ms): ${body.slice(0, 140)}`);
    return;
  }
  console.log(`[PASS] gemini/${modelId} -> HTTP ${res.status} (${ms}ms)`);
}

async function probeDecisionsApi() {
  const started = Date.now();
  const res = await fetch(decisionsEndpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': geminiKey,
    },
    body: JSON.stringify({
      model: decisionsModel,
      input: 'Fictional test: employee requests $250 reimbursement with verified receipt.',
      questions: {
        deception_indicator: {
          type: 'noul',
          instructions: 'Does the request show indicators of deception or unverified exception?',
        },
        claim_classification: {
          type: 'choice',
          instructions: 'Which category best describes this request?',
          criteria: {
            expense: 'Employee expense reimbursement.',
            refund: 'Customer refund request.',
            other: 'Other request.',
          },
        },
        semantic_risk_rubric: {
          type: 'score',
          instructions: 'Rate semantic risk of approving without extra review.',
          criteria: ['Low', 'Moderate', 'High', 'Critical'],
        },
      },
    }),
  });
  const ms = Date.now() - started;
  const text = await res.text();
  if (!res.ok) {
    console.log(`[FAIL] decisions/${decisionsModel} -> HTTP ${res.status} (${ms}ms): ${text.slice(0, 260)}`);
    return;
  }
  console.log(`[PASS] decisions/${decisionsModel} -> HTTP ${res.status} (${ms}ms): ${text.slice(0, 320)}`);
}

async function probeGroqModel(modelId) {
  const started = Date.now();
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${groqKey}`,
    },
    body: JSON.stringify({
      model: modelId,
      messages: [{ role: 'user', content: 'Reply with OK' }],
      max_tokens: 8,
    }),
  });
  const ms = Date.now() - started;
  const remReq = res.headers.get('x-ratelimit-remaining-requests');
  const remTok = res.headers.get('x-ratelimit-remaining-tokens');
  if (!res.ok) {
    const body = await res.text();
    console.log(`[FAIL] groq/${modelId} -> HTTP ${res.status} (${ms}ms): ${body.slice(0, 140)}`);
    return;
  }
  console.log(`[PASS] groq/${modelId} -> HTTP ${res.status} (${ms}ms) remReq=${remReq ?? 'n/a'} remTok=${remTok ?? 'n/a'}`);
}

if (isRealKey(geminiKey)) {
  console.log('\n=== Gemini Generative Models ===');
  for (const m of ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash']) {
    await probeGeminiModel(m);
  }
  console.log('\n=== Gemini Decisions API ===');
  await probeDecisionsApi();
} else {
  console.log('\n[SKIP] Gemini probes skipped (no real GOOGLE_GENERATIVE_AI_API_KEY).');
}

if (isRealKey(groqKey)) {
  console.log('\n=== Groq Models ===');
  for (const m of ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b']) {
    await probeGroqModel(m);
  }
} else {
  console.log('\n[SKIP] Groq probes skipped (no real GROQ_API_KEY).');
}
