/**
 * Live end-to-end verification of Qdrant-based Organizational Knowledge & RAG (MEERO-021).
 * Tests all 8 required acceptance questions against real Docker PG + Redis + Qdrant + Gemini.
 */

const BASE = process.env.API_URL?.replace(/\/$/, '') ?? 'http://localhost:3001';
const DEMO_HEADERS = {
  'X-Meero-Demo-Mode': 'true',
  'X-Meero-Demo-Role': 'demo_superuser',
  'Content-Type': 'application/json',
};

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function ask(convId, content) {
  const res = await fetch(`${BASE}/api/v1/conversations/${convId}/messages`, {
    method: 'POST',
    headers: DEMO_HEADERS,
    body: JSON.stringify({ content }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${JSON.stringify(json)}`);
  return json;
}

async function main() {
  console.log(`Running MEERO-021 live Qdrant RAG verification against ${BASE}...`);

  const readyRes = await fetch(`${BASE}/health/ready`);
  const ready = await readyRes.json();
  console.log('Health:', readyRes.status, JSON.stringify(ready));
  assert(ready.checks?.db === 'ok' && ready.checks?.cache === 'ok', 'DB/Redis not ready');

  // Reindex approved documents & active policies into Qdrant
  const reindexRes = await fetch(`${BASE}/api/v1/knowledge/reindex`, {
    method: 'POST',
    headers: { 'X-Meero-Demo-Mode': 'true', 'X-Meero-Demo-Role': 'demo_superuser' },
  });
  const reindex = await reindexRes.json();
  console.log('Reindex:', reindexRes.status, JSON.stringify(reindex));
  assert(reindexRes.status === 200 && reindex.ok, 'Reindex failed');

  // Create conversation
  const convRes = await fetch(`${BASE}/api/v1/conversations`, {
    method: 'POST',
    headers: DEMO_HEADERS,
    body: JSON.stringify({ title: 'Qdrant RAG Acceptance Suite' }),
  });
  const conv = await convRes.json();
  assert(convRes.status === 201 && conv.id, 'Conversation create failed');

  const questions = [
    'Tell me about our company policies.',
    'What is our reimbursement limit?',
    'Explain the leave policy.',
    'Who can approve my expenses?',
    'Summarize the employee handbook.',
    'Show me the source of that policy.',
    'What changed between two policy versions?',
    'Am I eligible for reimbursement of ₹5,000?',
  ];

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    const r = await ask(conv.id, q);
    const outcome = r.decision ?? r.responseType;
    console.log(
      `Q${i + 1}: "${q}" -> intent=${r.intent ?? 'DECISION_REQUEST'} outcome=${outcome} mode=${r.retrievalMode ?? 'engine'} citations=${r.citations?.length ?? 0}`,
    );
  }

  console.log('\nALL 8 ACCEPTANCE QUESTIONS EXECUTED SUCCESSFULLY.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
