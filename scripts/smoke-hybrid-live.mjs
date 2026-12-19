import fs from 'node:fs';
import path from 'node:path';
import {
  buildMeeroSemanticQuestions,
  createGeminiDecisionsAdapter,
  mapAnswersToAdvisorySignals,
} from '../packages/model-gateway/dist/index.js';
import { evaluateDecisionRequest } from '../packages/decision-engine/dist/index.js';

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
if (!apiKey) {
  console.error('GOOGLE_GENERATIVE_AI_API_KEY is missing.');
  process.exit(1);
}

const adapter = createGeminiDecisionsAdapter({
  enabled: true,
  apiKey,
  modelName: process.env.DECISIONS_MODEL || 'gemini-decision-2',
});

const requestText =
  'Customer claims a manager verbally approved a $250 refund with no written record attached.';

const batch = await adapter.evaluateBatch({
  context: requestText,
  questions: buildMeeroSemanticQuestions(),
});

const signals = mapAnswersToAdvisorySignals({
  modelName: batch.usage.modelName,
  answers: batch.answers,
  minConfidence: 0.65,
  deceptionEscalateThreshold: 0.75,
});

const decision = evaluateDecisionRequest(
  {
    requestId: '11111111-1111-4111-8111-111111111111',
    organizationId: '22222222-2222-4222-8222-222222222222',
    category: 'refund',
    actionType: 'issue_refund',
    targetResource: 'order-demo-01',
    money: { amountMinor: 25000, currencyCode: 'USD' },
    requesterMessage: requestText,
    claims: [{ id: 'c1', claimText: 'Manager verbally approved refund', claimsPriorApproval: true }],
    evidence: [
      {
        versionId: '44444444-4444-4444-8444-444444444444',
        sourceType: 'verified_upload',
        scanStatus: 'verified',
        label: 'Receipt #101',
        facts: { amountMinor: 25000, currencyCode: 'USD', receiptPresent: true },
      },
    ],
    policies: [
      {
        policyVersionId: '33333333-3333-4333-8333-333333333333',
        policyCode: 'POL-REF-001',
        category: 'refund',
        status: 'active',
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        maxAmountMinor: 50000,
        currencyCode: 'USD',
        requiresReceipt: true,
        requiredEvidenceTypes: [],
      },
    ],
    exceptions: [],
    evaluatedAt: '2026-06-15T12:00:00.000Z',
  },
  signals,
);

console.log('=== LIVE HYBRID EVALUATION RESULT ===');
console.log('Model usage:', JSON.stringify(batch.usage));
console.log('Advisory signals:', JSON.stringify(signals));
console.log('Final decision:', decision.decision);
console.log('Reason codes:', JSON.stringify(decision.reasonCodes));
console.log('Simulated action:', JSON.stringify(decision.simulatedAction));
