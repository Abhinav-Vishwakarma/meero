import {
  approvalTasks,
  companyDocuments,
  decisionRequests,
  decisions,
  eq,
  evidenceItems,
  exceptions,
  policies,
} from '@meero/database';
import type { MeeroFastifyApp } from '../app.js';
import { requireDatabase } from '../lib/audit.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import type { AppDependencies } from '../types.js';

export function registerAnalyticsRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get('/api/v1/analytics/overview', { schema: { tags: ['analytics'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'request:read', actor.organizationId, actor.isDemoOrg);
    const db = requireDatabase(deps.db);

    const [reqRows, decRows, appRows, polRows, docRows, evRows, exRows] = await Promise.all([
      db.select().from(decisionRequests).where(eq(decisionRequests.organizationId, actor.organizationId)),
      db.select().from(decisions).where(eq(decisions.organizationId, actor.organizationId)),
      db.select().from(approvalTasks).where(eq(approvalTasks.organizationId, actor.organizationId)),
      db.select().from(policies).where(eq(policies.organizationId, actor.organizationId)),
      db.select().from(companyDocuments).where(eq(companyDocuments.organizationId, actor.organizationId)),
      db.select().from(evidenceItems).where(eq(evidenceItems.organizationId, actor.organizationId)),
      db.select().from(exceptions).where(eq(exceptions.organizationId, actor.organizationId)),
    ]);

    const outcomeCounts: Record<string, number> = {
      approve: 0,
      reject: 0,
      request_info: 0,
      escalate: 0,
    };
    const reasonCounts = new Map<string, number>();

    for (const d of decRows) {
      outcomeCounts[d.outcome] = (outcomeCounts[d.outcome] ?? 0) + 1;
      for (const code of d.reasonCodesJson) {
        reasonCounts.set(code, (reasonCounts.get(code) ?? 0) + 1);
      }
    }

    const categoryCounts = new Map<string, number>();
    for (const r of reqRows) {
      categoryCounts.set(r.category, (categoryCounts.get(r.category) ?? 0) + 1);
    }

    return {
      totals: {
        requests: reqRows.length,
        decisions: decRows.length,
        approved: outcomeCounts.approve ?? 0,
        rejected: outcomeCounts.reject ?? 0,
        requestInfo: outcomeCounts.request_info ?? 0,
        escalated: outcomeCounts.escalate ?? 0,
        pendingApprovals: appRows.filter((a) => a.status === 'pending').length,
        activePolicies: polRows.filter((p) => p.status === 'active').length,
        totalPolicies: polRows.length,
        companyDocuments: docRows.length,
        pendingDocuments: docRows.filter((d) => d.status === 'pending_review').length,
        verifiedEvidence: evRows.filter((e) => e.status === 'verified').length,
        totalEvidence: evRows.length,
        activeExceptions: exRows.filter((e) => e.status === 'active').length,
      },
      outcomesBreakdown: [
        { name: 'Approved', value: outcomeCounts.approve ?? 0 },
        { name: 'Rejected', value: outcomeCounts.reject ?? 0 },
        { name: 'Request Info', value: outcomeCounts.request_info ?? 0 },
        { name: 'Escalated', value: outcomeCounts.escalate ?? 0 },
      ],
      categoryBreakdown: Array.from(categoryCounts.entries()).map(([name, value]) => ({ name, value })),
      topReasonCodes: Array.from(reasonCounts.entries())
        .map(([code, count]) => ({ code, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8),
      modelMetrics: deps.metrics.snapshot(),
    };
  });
}
