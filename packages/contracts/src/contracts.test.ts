import { describe, expect, it } from 'vitest';
import {
  DecisionOutcomeSchema,
  ErrorEnvelopeSchema,
  ExecutionEventSchema,
  MoneySchema,
  PermissionSchema,
  RoleKeySchema,
} from './index.js';

describe('contracts', () => {
  it('enforces integer minor units for MoneySchema', () => {
    expect(MoneySchema.safeParse({ amountMinor: 1500, currencyCode: 'USD' }).success).toBe(true);
    expect(MoneySchema.safeParse({ amountMinor: 15.5, currencyCode: 'USD' }).success).toBe(false);
    expect(MoneySchema.safeParse({ amountMinor: -100, currencyCode: 'USD' }).success).toBe(false);
    expect(MoneySchema.safeParse({ amountMinor: 100, currencyCode: 'usd' }).success).toBe(false);
    expect(
      MoneySchema.safeParse({ amountMinor: 100, currencyCode: 'USD', extra: true }).success,
    ).toBe(false);
  });

  it('validates canonical decision outcomes', () => {
    expect(DecisionOutcomeSchema.options).toEqual([
      'approve',
      'reject',
      'request_info',
      'escalate',
    ]);
  });

  it('validates role keys and permissions count', () => {
    expect(RoleKeySchema.options).toHaveLength(11);
    expect(PermissionSchema.options).toHaveLength(19);
  });

  it('validates strict error envelopes', () => {
    const valid = ErrorEnvelopeSchema.safeParse({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid payload.',
        correlationId: 'req_01JXYZ1234',
        details: [{ path: 'amountMinor', message: 'Must be an integer.' }],
      },
    });
    expect(valid.success).toBe(true);
  });

  it('validates typed SSE execution events', () => {
    const valid = ExecutionEventSchema.safeParse({
      eventId: '11111111-1111-4111-8111-111111111111',
      runId: '22222222-2222-4222-8222-222222222222',
      sequenceNo: 1,
      eventType: 'run.started',
      timestamp: '2026-12-19T03:00:00.000Z',
      status: 'in_progress',
      message: 'Starting evidence evaluation.',
    });
    expect(valid.success).toBe(true);
  });
});
