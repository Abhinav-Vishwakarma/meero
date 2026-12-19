import { DecisionSummaryCard, PolicyEvaluationCard } from '@meero/ui';
import Link from 'next/link';
import React from 'react';
import { AgentActivityTimeline } from '@/components/agent-activity-timeline';
import { DashboardShell } from '@/components/shells';
import { DEMO_SCENARIOS } from '@/lib/demo-scenarios';

export default async function DecisionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactElement> {
  const { id } = await params;
  const scenario = DEMO_SCENARIOS.find((s) => s.id === id) ?? DEMO_SCENARIOS[0];

  if (!scenario) {
    return (
      <DashboardShell title="Decision Not Found">
        <p style={{ color: 'var(--text-secondary)' }}>Decision record not found.</p>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title={`Decision · ${scenario.label}`}>
      <div className="space-y-4">
        <Link
          href="/requests"
          className="inline-block text-xs font-medium underline"
          style={{ color: 'var(--accent-primary)' }}
        >
          ← Back to My Requests
        </Link>

        <DecisionSummaryCard
          decision={scenario.result.decision}
          reasonSummary={scenario.result.reasonSummary}
          reasonCodes={scenario.result.reasonCodes}
          riskLevel={scenario.result.riskLevel}
          policyVersionIds={scenario.result.policyVersionIds}
          evidenceVersionIds={scenario.result.evidenceVersionIds}
          simulated={scenario.result.simulatedAction.simulated}
        />

        <AgentActivityTimeline events={scenario.events} defaultExpanded />

        {scenario.result.ruleEvaluations.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {scenario.result.ruleEvaluations.map((ev) => (
              <PolicyEvaluationCard key={`${ev.policyCode}-${ev.ruleCode}`} evaluation={ev} />
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
