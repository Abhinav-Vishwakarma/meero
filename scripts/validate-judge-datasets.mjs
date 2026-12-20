import { readFileSync } from 'node:fs';
import { evaluateDecisionRequest } from '../packages/decision-engine/dist/index.js';

const files = [
  'examples/judge/paired-cases.json',
  'examples/judge/bulk-10-cases.json',
  'examples/judge/bulk-25-cases.json',
  'examples/judge/bulk-50-cases.json',
  'examples/judge/bulk-100-cases.json',
];

let total = 0;
let passed = 0;
let failed = 0;

const singleInput = JSON.parse(readFileSync('examples/judge/single-case.json', 'utf8'));
const singleRes = evaluateDecisionRequest(singleInput);
total++;
if (singleRes.decision === 'reject') passed++;
else failed++;

for (const file of files) {
  const data = JSON.parse(readFileSync(file, 'utf8'));
  for (const item of data.cases) {
    total++;
    const res = evaluateDecisionRequest(item.input);
    if (res.decision === item.expected_decision) {
      passed++;
    } else {
      failed++;
      console.error(`FAIL ${file} ${item.case_id}: expected=${item.expected_decision}, actual=${res.decision}`);
    }
  }
}

console.log(`Validated ${total} sample dataset cases against @meero/decision-engine: ${passed} PASS, ${failed} FAIL`);
if (failed > 0) process.exit(1);
