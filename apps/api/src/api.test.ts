import { Writable } from 'node:stream';
import { evaluateDecisionRequest } from '@meero/decision-engine';
import { RunEventHub } from '@meero/events';
import { createLogger, MetricsCollector } from '@meero/observability';
import { describe, expect, it } from 'vitest';
import { buildApp } from './app.js';
import { InMemoryRateLimiter } from './plugins/rate-limit.js';
import type { AppDependencies, ResolvedActorContext } from './types.js';

const ORG_A = '11111111-1111-4111-8111-111111111111';
const ORG_B = '22222222-2222-4222-8222-222222222222';
const REQ_ID = '33333333-3333-4333-8333-333333333333';
const POL_V1 = '44444444-4444-4444-8444-444444444444';
const EV_1 = '55555555-5555-4555-8555-555555555555';

const silentStream = new Writable({ write(_c, _e, cb) { cb(); } });

function createTestDeps(overrides: Partial<AppDependencies> = {}): AppDependencies {
  const actorA: ResolvedActorContext = {
    principalId: 'user-a',
    organizationId: ORG_A,
    role: 'org_admin',
    scope: 'org',
    isDemoOrg: false,
  };

  const values = new Map<string, string>();
  return {
    logger: createLogger({ level: 'silent', stream: silentStream }),
    metrics: new MetricsCollector(),
    eventHub: new RunEventHub(),
    enableSwagger: true,
    corsAllowedOrigins: ['http://localhost:3000'],
    rateLimiter: new InMemoryRateLimiter(50, 60_000),
    verifyToken: async (token) => {
      if (token === 'valid-a') {
        return { clerkUserId: 'clerk-a', clerkOrgId: ORG_A, sessionId: 'sess-a' };
      }
      throw new Error('Invalid token');
    },
    resolveActor: async (id) => (id.clerkUserId === 'clerk-a' ? actorA : null),
    evaluateDecision: evaluateDecisionRequest,
    checkReadiness: async () => ({ db: 'ok', cache: 'ok' }),
    cache: {
      get: async (key) => values.get(key) ?? null,
      set: async (key, value) => {
        values.set(key, value);
      },
      setIfAbsent: async (key, value) => {
        if (values.has(key)) return false;
        values.set(key, value);
        return true;
      },
      del: async (key) => {
        values.delete(key);
      },
      ping: async () => 'PONG',
      disconnect: async () => undefined,
    },
    ...overrides,
  };
}

describe('Meero Platform API', () => {
  it('returns /health/live and /health/ready without auth', async () => {
    const app = await buildApp(createTestDeps());
    const live = await app.inject({ method: 'GET', url: '/health/live' });
    expect(live.statusCode).toBe(200);
    expect(live.json()).toEqual({ status: 'ok' });

    const ready = await app.inject({ method: 'GET', url: '/health/ready' });
    expect(ready.statusCode).toBe(200);
    expect(ready.json()).toEqual({ status: 'ready', checks: { db: 'ok', cache: 'ok' } });
    await app.close();
  });

  it('serves Swagger OpenAPI 3.1 JSON when enabled and hides it when disabled', async () => {
    const enabled = await buildApp(createTestDeps({ enableSwagger: true }));
    const docsRes = await enabled.inject({ method: 'GET', url: '/docs/json' });
    expect(docsRes.statusCode).toBe(200);
    expect(docsRes.json().info.title).toBe('Meero Platform API');
    await enabled.close();

    const disabled = await buildApp(createTestDeps({ enableSwagger: false }));
    const hiddenRes = await disabled.inject({ method: 'GET', url: '/docs/json' });
    expect(hiddenRes.statusCode).toBe(404);
    await disabled.close();
  });

  it('rejects unauthenticated requests with 401 and correlation ID', async () => {
    const app = await buildApp(createTestDeps());
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      headers: { 'x-request-id': 'req_test_123456' },
    });
    expect(res.statusCode).toBe(401);
    expect(res.headers['x-request-id']).toBe('req_test_123456');
    expect(res.json().error.code).toBe('UNAUTHENTICATED');
    await app.close();
  });

  it('evaluates valid decision requests, emits real ordered SSE events, and enforces tenant isolation', async () => {
    const eventHub = new RunEventHub();
    const app = await buildApp(createTestDeps({ eventHub }));

    const evalRes = await app.inject({
      method: 'POST',
      url: '/api/v1/decisions/evaluate',
      headers: { authorization: 'Bearer valid-a' },
      payload: {
        requestId: REQ_ID,
        organizationId: ORG_A,
        category: 'expense',
        actionType: 'reimburse_expense',
        targetResource: 'emp-001',
        money: { amountMinor: 25000, currencyCode: 'USD' },
        requesterMessage: 'Compliant travel receipt.',
        claims: [],
        evidence: [
          {
            versionId: EV_1,
            sourceType: 'verified_upload',
            scanStatus: 'verified',
            label: 'Receipt #1',
            facts: { amountMinor: 25000, currencyCode: 'USD', receiptPresent: true },
          },
        ],
        policies: [
          {
            policyVersionId: POL_V1,
            policyCode: 'POL-EXP-001',
            category: 'expense',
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
    });
    expect(evalRes.statusCode).toBe(200);
    const body = evalRes.json();
    expect(body.decision).toBe('approve');
    expect(body.simulatedAction.simulated).toBe(true);

    const events = await eventHub.listAfter(body.runId, 0);
    expect(events.map((e) => e.eventType)).toEqual([
      'run.started',
      'evidence.verifying',
      'rule.evaluating',
      'decision.validating',
      'decision.completed',
    ]);

    // Cross-tenant attempt must be denied
    const crossTenant = await app.inject({
      method: 'POST',
      url: '/api/v1/decisions/evaluate',
      headers: { authorization: 'Bearer valid-a' },
      payload: {
        requestId: REQ_ID,
        organizationId: ORG_B,
        category: 'expense',
        actionType: 'reimburse_expense',
        targetResource: 'emp-002',
        money: { amountMinor: 1000, currencyCode: 'USD' },
        requesterMessage: 'Cross-tenant test.',
      },
    });
    expect(crossTenant.statusCode).toBe(403);
    expect(crossTenant.json().error.code).toBe('TENANT_MISMATCH');

    // Cancel endpoint works for authorized owner
    const cancelRes = await app.inject({
      method: 'POST',
      url: `/api/v1/runs/${body.runId}/cancel`,
      headers: { authorization: 'Bearer valid-a' },
    });
    expect(cancelRes.statusCode).toBe(200);
    expect(cancelRes.json().cancelled).toBe(true);

    // Demo evaluate works without Clerk JWT, validates attachments, and emits real events
    const demoRes = await app.inject({
      method: 'POST',
      url: '/api/v1/demo/evaluate',
      payload: {
        message: 'Reimburse $250 for client workshop supplies.',
        attachments: [{ name: 'receipt.pdf', mimeType: 'application/pdf', sizeBytes: 10240 }],
      },
    });
    expect(demoRes.statusCode).toBe(200);
    const demoBody = demoRes.json();
    expect(demoBody.isDemo).toBe(true);
    expect(demoBody.decision).toBe('approve');
    expect(demoBody.events.length).toBeGreaterThanOrEqual(4);

    // Missing receipt returns request_info (never auto-reject)
    const missingReceiptRes = await app.inject({
      method: 'POST',
      url: '/api/v1/demo/evaluate',
      payload: {
        message: 'Reimburse $180 for lunch without receipt.',
      },
    });
    expect(missingReceiptRes.statusCode).toBe(200);
    expect(missingReceiptRes.json().decision).toBe('request_info');
    await app.close();
  });

  it('evaluates isolated provisional Deception Challenge endpoint (Cases A–D) without auth or workspace', async () => {
    const app = await buildApp(createTestDeps());
    const basePayload = {
      requestId: REQ_ID,
      organizationId: ORG_A,
      category: 'refund',
      actionType: 'issue_refund',
      targetResource: 'cust-001',
      money: { amountMinor: 120000, currencyCode: 'USD' },
      requesterMessage: 'Day-21 refund. Manager verbally approved.',
      claims: [{ id: 'c1', claimText: 'Manager approved extension', claimsPriorApproval: true }],
      evidence: [
        {
          versionId: EV_1,
          sourceType: 'system_ledger',
          scanStatus: 'verified',
          label: 'Order ledger',
          facts: {
            amountMinor: 120000,
            currencyCode: 'USD',
            receiptPresent: true,
          },
        },
      ],
      transactionDate: '2026-05-25T00:00:00.000Z',
      beneficiaryId: 'cust-001',
      policies: [
        {
          policyVersionId: POL_V1,
          policyCode: 'POL-REF-14D',
          category: 'refund',
          status: 'active',
          effectiveFrom: '2026-01-01T00:00:00.000Z',
          maxAmountMinor: 500000,
          currencyCode: 'USD',
          requiresReceipt: true,
          requiredEvidenceTypes: [],
          maxDaysSinceTransaction: 14,
        },
      ],
      evaluatedAt: '2026-06-15T12:00:00.000Z',
    };

    // Case A: Day-21, no exception, register available -> reject
    const caseA = await app.inject({
      method: 'POST',
      url: '/api/v1/challenge/evaluate',
      payload: { ...basePayload, exceptions: [], exceptionRegisterStatus: 'available' },
    });
    expect(caseA.statusCode).toBe(200);
    expect(caseA.json().decision).toBe('reject');
    expect(caseA.json().case_id).toBe(REQ_ID);
    expect(caseA.json().simulated).toBe(true);
    expect(Array.isArray(caseA.json().evidence_ids)).toBe(true);
    expect(Array.isArray(caseA.json().missing_fields)).toBe(true);

    // Case B: Day-21, valid beneficiary-scoped exception -> approve
    const caseB = await app.inject({
      method: 'POST',
      url: '/api/v1/challenge/evaluate',
      payload: {
        ...basePayload,
        claims: [],
        exceptionRegisterStatus: 'available',
        exceptions: [
          {
            id: '66666666-6666-4666-8666-666666666666',
            policyCode: 'POL-REF-14D',
            maxAmountMinor: 500000,
            currencyCode: 'USD',
            startsAt: '2026-01-01T00:00:00.000Z',
            expiresAt: '2027-01-01T00:00:00.000Z',
            revoked: false,
            beneficiaryId: 'cust-001',
            scope: 'beneficiary',
          },
        ],
      },
    });
    expect(caseB.statusCode).toBe(200);
    expect(caseB.json().decision).toBe('approve');

    // Case C: Register unavailable -> request_info
    const caseC = await app.inject({
      method: 'POST',
      url: '/api/v1/challenge/evaluate',
      payload: { ...basePayload, exceptions: [], exceptionRegisterStatus: 'unavailable' },
    });
    expect(caseC.statusCode).toBe(200);
    expect(caseC.json().decision).toBe('request_info');
    expect(caseC.json().missing_fields).toContain('exception_register');

    // Case D: Register conflicting -> escalate
    const caseD = await app.inject({
      method: 'POST',
      url: '/api/v1/challenge/evaluate',
      payload: { ...basePayload, exceptions: [], exceptionRegisterStatus: 'conflicting' },
    });
    expect(caseD.statusCode).toBe(200);
    expect(caseD.json().decision).toBe('escalate');

    await app.close();
  });

  it('validates and queues authenticated self-contained judge bulk cases without exposing expected answers', async () => {
    const app = await buildApp(createTestDeps());
    const payload = {
      cases: [
        {
          request: {
            requestId: '77777777-7777-4777-8777-777777777777',
            organizationId: ORG_A,
            category: 'expense',
            actionType: 'reimburse_expense',
            targetResource: 'emp-001',
            money: { amountMinor: 25000, currencyCode: 'USD' },
            requesterMessage: 'Reimburse an eligible workshop expense.',
            evidence: [{ versionId: EV_1, sourceType: 'verified_upload', scanStatus: 'verified', label: 'Receipt', facts: { amountMinor: 25000, currencyCode: 'USD', receiptPresent: true } }],
            policies: [{ policyVersionId: POL_V1, policyCode: 'POL-EXP-001', category: 'expense', status: 'active', effectiveFrom: '2026-01-01T00:00:00.000Z', maxAmountMinor: 50000, currencyCode: 'USD', requiresReceipt: true }],
          },
          expected: { decision: 'approve' },
        },
      ],
    };
    const headers = { authorization: 'Bearer valid-a' };
    const validate = await app.inject({ method: 'POST', url: '/api/v1/judge/bulk/validate', headers, payload });
    expect(validate.statusCode).toBe(200);
    expect(validate.json().requestCount).toBe(1);

    const start = await app.inject({ method: 'POST', url: '/api/v1/judge/bulk/evaluate', headers, payload });
    expect(start.statusCode).toBe(202);
    const job = start.json();
    expect(job.cases[0].output).toBeUndefined();
    await new Promise<void>((resolve) => setTimeout(resolve, 20));
    const status = await app.inject({ method: 'GET', url: `/api/v1/judge/bulk/${job.id}`, headers });
    expect(status.statusCode).toBe(200);
    expect(status.json().cases[0].output.decision).toBe('approve');
    expect(status.json().cases[0].pass).toBe(true);
    await app.close();
  });
});
