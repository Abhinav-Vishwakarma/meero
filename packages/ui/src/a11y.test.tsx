// @vitest-environment jsdom
import { render } from '@testing-library/react';
import axe from 'axe-core';
import React from 'react';
import { describe, expect, it } from 'vitest';
import {
  ApprovalActionCard,
  DecisionSummaryCard,
  EvidenceVerificationCard,
  PolicyEvaluationCard,
} from './cards.js';
import { MeeroLogo } from './meero-logo.js';

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const [bright, dark] = l1 >= l2 ? [l1, l2] : [l2, l1];
  return (bright + 0.05) / (dark + 0.05);
}

describe('accessibility (axe-core without Playwright + WCAG AA contrast)', () => {
  it('passes axe-core checks on MeeroLogo and all domain cards', async () => {
    const { container } = render(
      <main>
        <MeeroLogo size={32} />
        <DecisionSummaryCard
          decision="approve"
          reasonSummary="Satisfies active policy."
          reasonCodes={['POLICY_SATISFIED']}
          riskLevel="low"
          policyVersionIds={['11111111-1111-4111-8111-111111111111']}
          evidenceVersionIds={['22222222-2222-4222-8222-222222222222']}
        />
        <EvidenceVerificationCard
          evidence={{
            versionId: '22222222-2222-4222-8222-222222222222',
            sourceType: 'verified_upload',
            scanStatus: 'verified',
            label: 'Receipt #101',
            facts: { receiptPresent: true },
          }}
        />
        <PolicyEvaluationCard
          evaluation={{
            policyVersionId: '11111111-1111-4111-8111-111111111111',
            policyCode: 'POL-EXP-001',
            ruleCode: 'MONETARY_LIMIT',
            outcome: 'pass',
            reasonCode: 'WITHIN_POLICY_LIMIT',
            message: 'Within limit.',
          }}
        />
        <ApprovalActionCard
          status="pending"
          requiredRole="Manager"
          summary="Awaiting human review."
        />
      </main>,
    );

    const results = await axe.run(container, {
      rules: {
        // jsdom does not compute CSS variables/layout paint for color-contrast
        'color-contrast': { enabled: false },
      },
    });
    expect(results.violations).toEqual([]);
  });

  it('meets WCAG 2.1 AA contrast ratios (>= 4.5:1) on primary light & dark token pairs', () => {
    // Dark theme
    expect(contrastRatio('#F1F5F9', '#0B0D17')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#B5B8CC', '#121522')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#818CF8', '#0B0D17')).toBeGreaterThanOrEqual(4.5);

    // Light theme
    expect(contrastRatio('#0F172A', '#F8FAFC')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#64748B', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#4F46E5', '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });
});
