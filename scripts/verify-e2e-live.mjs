/**
 * Live end-to-end verification script against a running Meero API server
 * connected to real PostgreSQL and Redis.
 * Uses strictly fictional demo data scoped to the isolated meero-demo workspace.
 */

const BASE = process.env.API_URL?.replace(/\/$/, '') ?? 'http://localhost:3001';
const DEMO_HEADERS = {
  'X-Meero-Demo-Mode': 'true',
  'X-Meero-Demo-Role': 'demo_superuser',
};

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      ...DEMO_HEADERS,
      ...(opts.headers ?? {}),
    },
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: res.status, json, text };
}

async function main() {
  console.log(`Verifying live Meero API at ${BASE}...`);

  // 1. Live & Ready (real PostgreSQL + Redis probes)
  const live = await fetch(`${BASE}/health/live`);
  assert(live.status === 200, `/health/live expected 200, got ${live.status}`);
  const ready = await fetch(`${BASE}/health/ready`);
  const readyJson = await ready.json();
  console.log('1. /health/ready:', ready.status, JSON.stringify(readyJson));
  assert(ready.status === 200 && readyJson.checks?.db === 'ok' && readyJson.checks?.cache === 'ok', 'Readiness failed');

  // 2. Unauthenticated blocked
  const unauth = await fetch(`${BASE}/api/v1/policies`);
  assert(unauth.status === 401, `Unauthenticated /api/v1/policies expected 401, got ${unauth.status}`);
  console.log('2. Unauthenticated access properly denied (401).');

  // 3. Security: demo role CANNOT access platform super admin
  const plat = await req('/api/v1/platform/overview');
  assert(plat.status === 403, `Demo accessing /platform/overview expected 403, got ${plat.status}`);
  console.log('3. Demo isolation enforced on /api/v1/platform/overview (403).');

  // 4. Upload company policy document (real multipart)
  const docContent =
    'Fictional Q4 Travel Policy: Employees may claim up to $450.00 USD automatically with an itemized receipt. Claims above $450.00 escalate to Finance.';
  const docFd = new FormData();
  docFd.append('title', 'Smoke Test Travel Policy');
  docFd.append('category', 'expense_policy');
  docFd.append('tags', 'smoke,travel');
  docFd.append('file', new Blob([docContent], { type: 'text/plain' }), 'smoke-travel-policy.txt');

  const docRes = await req('/api/v1/documents', { method: 'POST', body: docFd });
  assert(docRes.status === 201, `Document upload expected 201, got ${docRes.status}: ${docRes.text}`);
  const docId = docRes.json.id;
  console.log(`4. Document uploaded & parsed: ${docId} (driver=${docRes.json.currentVersion?.storageDriver}, status=${docRes.json.status})`);

  // 5. Approve company document
  const approveDoc = await req(`/api/v1/documents/${docId}/approve`, { method: 'POST' });
  assert(approveDoc.status === 200 && approveDoc.json.status === 'approved', 'Document approve failed');
  console.log('5. Company document approved.');

  // 6. Create & publish policy
  const uniqueCode = `POL-SMK-${Date.now().toString().slice(-4)}`;
  const polRes = await req('/api/v1/policies', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code: uniqueCode,
      title: 'Smoke Test Policy',
      category: 'expense',
      contentMarkdown: docContent,
      rules: { maxAutoApproveMinor: 45_000, currencyCode: 'USD', requiresReceipt: true, allowExceptions: true },
    }),
  });
  assert(polRes.status === 201, `Policy create expected 201, got ${polRes.status}: ${polRes.text}`);
  const polId = polRes.json.id;
  const pubRes = await req(`/api/v1/policies/${polId}/publish`, { method: 'POST' });
  assert(pubRes.status === 200 && pubRes.json.status === 'active', 'Policy publish failed');
  console.log(`6. Policy ${uniqueCode} created & published.`);

  // 7. Create conversation & submit request WITHOUT receipt -> request_info
  const convRes = await req('/api/v1/conversations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Smoke test hotel claim' }),
  });
  assert(convRes.status === 201, `Conversation create expected 201, got ${convRes.status}`);
  const convId = convRes.json.id;

  const msgNoReceipt = await req(`/api/v1/conversations/${convId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: 'Please reimburse my $210.00 hotel room.',
      category: 'expense',
      amountMinor: 21_000,
    }),
  });
  assert(msgNoReceipt.status === 201, `Message eval expected 201, got ${msgNoReceipt.status}: ${msgNoReceipt.text}`);
  const reqId = msgNoReceipt.json.request?.id;
  console.log(`7. Without receipt -> decision=${msgNoReceipt.json.decision} (requestId=${reqId})`);

  // 8. Upload real evidence receipt & verify it
  const evFd = new FormData();
  evFd.append('label', 'Hotel Receipt $210');
  evFd.append('amountMinor', '21000');
  evFd.append('file', new Blob(['Hotel Folio Paid: $210.00 USD'], { type: 'text/plain' }), 'hotel-receipt.txt');
  const evRes = await req('/api/v1/evidence', { method: 'POST', body: evFd });
  assert(evRes.status === 201, `Evidence upload expected 201, got ${evRes.status}: ${evRes.text}`);
  const evId = evRes.json.id;
  const verRes = await req(`/api/v1/evidence/${evId}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes: 'Verified during smoke test.' }),
  });
  assert(verRes.status === 200 && verRes.json.status === 'verified', 'Evidence verify failed');
  console.log(`8. Evidence uploaded & verified (${evId}).`);

  // 9. Resubmit request with verified evidence -> approve
  const resubRes = await req(`/api/v1/requests/${reqId}/resubmit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'Attached verified hotel receipt.', evidenceItemIds: [evId] }),
  });
  assert(resubRes.status === 200, `Resubmit expected 200, got ${resubRes.status}: ${resubRes.text}`);
  console.log(`9. Resubmitted with verified receipt -> outcome=${resubRes.json.decision?.outcome}`);

  // 10. Paired-case simulation
  const simRes = await req('/api/v1/simulations/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      category: 'expense',
      amountMinor: 32_000,
      currencyCode: 'USD',
      policyMaxMinor: 50_000,
      requiresReceipt: true,
      baselineMessage: 'Reimburse $320 hotel',
      baselineHasReceipt: false,
      variantHasReceipt: true,
    }),
  });
  assert(simRes.status === 200 && simRes.json.outcomeChanged === true, 'Simulation diff failed');
  console.log(`10. Simulation Lab paired-case: ${simRes.json.baseline.decision} -> ${simRes.json.variant.decision}`);

  // 11. Real analytics & audit trail
  const analytics = await req('/api/v1/analytics/overview');
  assert(analytics.status === 200 && analytics.json.totals?.requests > 0, 'Analytics failed');
  const audit = await req('/api/v1/audit');
  assert(audit.status === 200 && audit.json.items?.length > 0, 'Audit failed');
  console.log(`11. Analytics requests=${analytics.json.totals.requests}, audit events=${audit.json.items.length}`);

  console.log('\nALL LIVE E2E VERIFICATION CHECKS PASSED.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
