import { randomUUID } from 'node:crypto';
import {
  PolicyCreateSchema,
  PolicyDraftGenerateSchema,
  PolicyTestSchema,
  PolicyUpdateSchema,
} from '@meero/contracts';
import { and, desc, eq, policies, policyVersions } from '@meero/database';
import type { MeeroFastifyApp } from '../app.js';
import { createNotification, isUuid, recordAuditEvent, requireDatabase } from '../lib/audit.js';
import { deactivateKnowledgeSource, indexPolicyVersion } from '../lib/knowledge-service.js';
import { authenticateRequest, enforcePermission } from '../plugins/auth.js';
import { ApiHttpError } from '../plugins/correlation-and-errors.js';
import type { AppDependencies } from '../types.js';

const POLICY_TEMPLATES = [
  {
    id: 'tpl-expense',
    code: 'POL-EXP-TPL',
    title: 'Standard Employee Expense Reimbursement',
    category: 'expense',
    contentMarkdown:
      '# Expense Reimbursement Policy\n\n- Auto-approve eligible claims up to **$500.00 USD** with an itemized receipt.\n- Escalate claims above $500.00 USD to Finance Reviewer.\n- Verbal approvals never waive receipt or limit rules.',
    rules: { maxAutoApproveMinor: 50_000, currencyCode: 'USD', requiresReceipt: true, allowExceptions: true },
  },
  {
    id: 'tpl-refund',
    code: 'POL-REF-TPL',
    title: 'Customer Refund & Cancellation Policy',
    category: 'refund',
    contentMarkdown:
      '# Refund Authorization Policy\n\n- Eligible verified refunds up to **$500.00 USD** within 30 days may auto-approve.\n- Refunds without proof of purchase require `request_info`.\n- Conflicting authoritative payment records must escalate.',
    rules: { maxAutoApproveMinor: 50_000, currencyCode: 'USD', requiresReceipt: true, allowExceptions: true },
  },
  {
    id: 'tpl-procurement',
    code: 'POL-PRO-TPL',
    title: 'Vendor Procurement Approval Policy',
    category: 'purchase',
    contentMarkdown:
      '# Vendor Procurement Policy\n\n- Standard software/service renewals up to **$1,000.00 USD** with invoice.\n- Above $1,000.00 USD requires Department Manager & Finance approval.',
    rules: { maxAutoApproveMinor: 100_000, currencyCode: 'USD', requiresReceipt: true, allowExceptions: false },
  },
];

export function registerPolicyRoutes(app: MeeroFastifyApp, deps: AppDependencies): void {
  app.get('/api/v1/policy-templates', { schema: { tags: ['policies'] } }, async () => ({
    items: POLICY_TEMPLATES,
  }));

  app.get<{ Querystring: { status?: string; category?: string } }>(
    '/api/v1/policies',
    { schema: { tags: ['policies'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:read', actor.organizationId, actor.isDemoOrg);
      const db = requireDatabase(deps.db);

      const rows = await db
        .select()
        .from(policies)
        .where(eq(policies.organizationId, actor.organizationId))
        .orderBy(desc(policies.updatedAt));

      const versions = await db
        .select()
        .from(policyVersions)
        .where(eq(policyVersions.organizationId, actor.organizationId))
        .orderBy(desc(policyVersions.versionNumber));

      const items = rows
        .filter((p) => (!req.query.status ? true : p.status === req.query.status))
        .filter((p) => (!req.query.category ? true : p.category === req.query.category))
        .map((p) => ({
          ...p,
          activeVersion: versions.find((v) => v.id === p.activeVersionId) ?? null,
          latestVersion: versions.find((v) => v.policyId === p.id) ?? null,
          versionCount: versions.filter((v) => v.policyId === p.id).length,
        }));

      return { items };
    },
  );

  app.get<{ Params: { id: string } }>(
    '/api/v1/policies/:id',
    { schema: { tags: ['policies'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:read', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid policy ID.');
      const db = requireDatabase(deps.db);

      const [pol] = await db
        .select()
        .from(policies)
        .where(and(eq(policies.id, req.params.id), eq(policies.organizationId, actor.organizationId)))
        .limit(1);
      if (!pol) throw new ApiHttpError(404, 'NOT_FOUND', 'Policy not found.');

      const versions = await db
        .select()
        .from(policyVersions)
        .where(
          and(
            eq(policyVersions.policyId, pol.id),
            eq(policyVersions.organizationId, actor.organizationId),
          ),
        )
        .orderBy(desc(policyVersions.versionNumber));

      return { ...pol, versions };
    },
  );

  app.post('/api/v1/policies', { schema: { tags: ['policies'] } }, async (req, reply) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'policy:create', actor.organizationId, actor.isDemoOrg);
    const body = PolicyCreateSchema.parse(req.body);
    const db = requireDatabase(deps.db);

    const [created] = await db
      .insert(policies)
      .values({
        organizationId: actor.organizationId,
        departmentId: body.departmentId ?? null,
        code: body.code,
        title: body.title,
        category: body.category,
        status: 'draft',
      })
      .returning();
    if (!created) throw new ApiHttpError(500, 'INTERNAL_ERROR', 'Failed to create policy.');

    const [ver] = await db
      .insert(policyVersions)
      .values({
        organizationId: actor.organizationId,
        policyId: created.id,
        versionNumber: 1,
        effectiveFrom: new Date(),
        contentMarkdown: body.contentMarkdown,
        rulesJson: body.rules,
        authorityLevel: 100,
      })
      .returning();

    await recordAuditEvent(db, {
      organizationId: actor.organizationId,
      correlationId: req.correlationId,
      actorType: 'user',
      actorId: actor.principalId,
      action: 'policy.created',
      resourceType: 'policy',
      resourceId: created.id,
      outcome: 'success',
      metadata: { code: created.code },
    });

    return reply.code(201).send({ ...created, latestVersion: ver });
  });

  app.patch<{ Params: { id: string } }>(
    '/api/v1/policies/:id',
    { schema: { tags: ['policies'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:update', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid policy ID.');
      const body = PolicyUpdateSchema.parse(req.body);
      const db = requireDatabase(deps.db);

      const [pol] = await db
        .select()
        .from(policies)
        .where(and(eq(policies.id, req.params.id), eq(policies.organizationId, actor.organizationId)))
        .limit(1);
      if (!pol) throw new ApiHttpError(404, 'NOT_FOUND', 'Policy not found.');

      if (body.title || body.category) {
        await db
          .update(policies)
          .set({
            ...(body.title ? { title: body.title } : {}),
            ...(body.category ? { category: body.category } : {}),
            updatedAt: new Date(),
          })
          .where(eq(policies.id, pol.id));
      }

      if (body.contentMarkdown || body.rules) {
        const versions = await db
          .select()
          .from(policyVersions)
          .where(eq(policyVersions.policyId, pol.id))
          .orderBy(desc(policyVersions.versionNumber));
        const latest = versions[0];
        // Published versions remain immutable — create new draft version automatically
        if (latest && latest.publishedAt) {
          await db.insert(policyVersions).values({
            organizationId: actor.organizationId,
            policyId: pol.id,
            versionNumber: latest.versionNumber + 1,
            effectiveFrom: new Date(),
            contentMarkdown: body.contentMarkdown ?? latest.contentMarkdown,
            rulesJson: body.rules ?? latest.rulesJson,
            authorityLevel: latest.authorityLevel,
          });
        } else if (latest) {
          await db
            .update(policyVersions)
            .set({
              ...(body.contentMarkdown ? { contentMarkdown: body.contentMarkdown } : {}),
              ...(body.rules ? { rulesJson: body.rules } : {}),
            })
            .where(eq(policyVersions.id, latest.id));
        }
      }

      const [updated] = await db.select().from(policies).where(eq(policies.id, pol.id)).limit(1);
      return updated;
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/v1/policies/:id/publish',
    { schema: { tags: ['policies'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:publish', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid policy ID.');
      const db = requireDatabase(deps.db);

      const [pol] = await db
        .select()
        .from(policies)
        .where(and(eq(policies.id, req.params.id), eq(policies.organizationId, actor.organizationId)))
        .limit(1);
      if (!pol) throw new ApiHttpError(404, 'NOT_FOUND', 'Policy not found.');

      const [latest] = await db
        .select()
        .from(policyVersions)
        .where(eq(policyVersions.policyId, pol.id))
        .orderBy(desc(policyVersions.versionNumber))
        .limit(1);
      if (!latest) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Policy has no version to publish.');

      await db
        .update(policyVersions)
        .set({ publishedBy: actor.principalId, publishedAt: new Date() })
        .where(eq(policyVersions.id, latest.id));

      const [updated] = await db
        .update(policies)
        .set({ status: 'active', activeVersionId: latest.id, updatedAt: new Date() })
        .where(eq(policies.id, pol.id))
        .returning();

      await indexPolicyVersion(db, deps.embeddings, deps.vectorStore, {
        organizationId: actor.organizationId,
        policyId: pol.id,
        versionId: latest.id,
        versionNumber: latest.versionNumber,
        departmentId: pol.departmentId,
        category: pol.category,
        policyCode: pol.code,
        title: pol.title,
        contentMarkdown: latest.contentMarkdown,
        rulesJson: latest.rulesJson,
      }).catch((err: unknown) => {
        req.log.warn(
          { errName: err instanceof Error ? err.name : 'UnknownError' },
          'Policy indexing skipped after publication',
        );
      });

      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: 'policy.published',
        resourceType: 'policy',
        resourceId: pol.id,
        outcome: 'success',
        metadata: { code: pol.code, versionNumber: latest.versionNumber },
      });

      await createNotification(db, {
        organizationId: actor.organizationId,
        type: 'policy_published',
        title: `${pol.code} v${latest.versionNumber} published`,
        message: `${pol.title} is now active for policy evaluations.`,
        resourceType: 'policy',
        resourceId: pol.id,
      });

      return updated;
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/v1/policies/:id/retire',
    { schema: { tags: ['policies'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:retire', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid policy ID.');
      const db = requireDatabase(deps.db);

      const [updated] = await db
        .update(policies)
        .set({ status: 'retired', updatedAt: new Date() })
        .where(and(eq(policies.id, req.params.id), eq(policies.organizationId, actor.organizationId)))
        .returning();
      if (!updated) throw new ApiHttpError(404, 'NOT_FOUND', 'Policy not found.');
      await deactivateKnowledgeSource(
        db,
        deps.vectorStore,
        actor.organizationId,
        'policy',
        updated.id,
      ).catch(() => undefined);

      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: 'policy.retired',
        resourceType: 'policy',
        resourceId: updated.id,
        outcome: 'success',
      });

      return updated;
    },
  );

  app.post<{ Params: { id: string } }>(
    '/api/v1/policies/:id/test',
    { schema: { tags: ['policies'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:read', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid policy ID.');
      const body = PolicyTestSchema.parse(req.body);
      const db = requireDatabase(deps.db);

      const [pol] = await db
        .select()
        .from(policies)
        .where(and(eq(policies.id, req.params.id), eq(policies.organizationId, actor.organizationId)))
        .limit(1);
      if (!pol) throw new ApiHttpError(404, 'NOT_FOUND', 'Policy not found.');

      const [ver] = await db
        .select()
        .from(policyVersions)
        .where(eq(policyVersions.policyId, pol.id))
        .orderBy(desc(policyVersions.versionNumber))
        .limit(1);
      const rules = (ver?.rulesJson ?? {}) as {
        maxAutoApproveMinor?: number;
        currencyCode?: string;
        requiresReceipt?: boolean;
      };

      return deps.evaluateDecision({
        requestId: randomUUID(),
        organizationId: actor.organizationId,
        category: pol.category,
        actionType: pol.category === 'refund' ? 'issue_refund' : 'reimburse_expense',
        targetResource: 'policy-test',
        money: { amountMinor: body.amountMinor, currencyCode: body.currencyCode },
        requesterMessage: body.message,
        claims: body.claimsPriorApproval
          ? [{ id: 'c1', claimText: 'Claims prior approval', claimsPriorApproval: true }]
          : [],
        evidence: body.hasReceipt
          ? [
              {
                versionId: randomUUID(),
                sourceType: 'verified_upload',
                scanStatus: 'verified',
                label: 'Test receipt',
                facts: { amountMinor: body.amountMinor, currencyCode: body.currencyCode, receiptPresent: true },
              },
            ]
          : [],
        policies: [
          {
            policyVersionId: ver?.id ?? randomUUID(),
            policyCode: pol.code,
            category: pol.category,
            status: 'active',
            effectiveFrom: '2026-01-01T00:00:00.000Z',
            maxAmountMinor: rules.maxAutoApproveMinor ?? 50_000,
            currencyCode: rules.currencyCode ?? 'USD',
            requiresReceipt: rules.requiresReceipt ?? true,
            requiredEvidenceTypes: [],
          },
        ],
        exceptions: [],
      });
    },
  );

  app.post('/api/v1/policies/generate-draft', { schema: { tags: ['policies'] } }, async (req) => {
    const actor = await authenticateRequest(req, deps);
    enforcePermission(actor, 'policy:create', actor.organizationId, actor.isDemoOrg);
    const body = PolicyDraftGenerateSchema.parse(req.body);

    if (deps.generatePolicyDraft) {
      return deps.generatePolicyDraft(body);
    }

    // Deterministic declarative rule extraction fallback — never auto-activates
    const thresholdMatch = /(?:\$|₹)\s?(\d+(?:,\d{3})*(?:\.\d{1,2})?)/.exec(body.sourceText);
    const amountMinor = thresholdMatch
      ? Math.round(Number.parseFloat((thresholdMatch[1] ?? '500').replace(/,/g, '')) * 100)
      : 50_000;
    const daysMatch = /(\d+)\s*(?:calendar\s+)?days?/i.exec(body.sourceText);
    const maxDaysSinceTransaction = daysMatch ? Number.parseInt(daysMatch[1] ?? '14', 10) : undefined;
    const tenureMatch = /(\d+)\s*days?\s*(?:of\s+)?(?:employment|tenure|service|probation)/i.exec(
      body.sourceText,
    );
    const minEmploymentDays = tenureMatch ? Number.parseInt(tenureMatch[1] ?? '90', 10) : undefined;
    const requireVendorBankMatch = /bank\s+account|vendor\s+bank|independent\s+verification/i.test(
      body.sourceText,
    );
    const requiresReceipt = /receipt|invoice|proof/i.test(body.sourceText);
    const currencyCode = body.sourceText.includes('₹') || /\bINR\b/i.test(body.sourceText) ? 'INR' : 'USD';

    return {
      contentMarkdown: `# ${body.title} (Draft)\n\n> Extracted candidate rules from uploaded untrusted text. Administrator review & publish required before activation.\n\n- Category: \`${body.category}\`\n- Auto-approve threshold: **${currencyCode} ${(amountMinor / 100).toFixed(2)}**\n- Receipt required: **${requiresReceipt ? 'Yes' : 'No'}**${maxDaysSinceTransaction ? `\n- Calendar-day window: **${maxDaysSinceTransaction} days**` : ''}${minEmploymentDays ? `\n- Minimum employment tenure: **${minEmploymentDays} days**` : ''}${requireVendorBankMatch ? '\n- Vendor bank account verification: **Required**' : ''}\n\n## Source Summary\n${body.sourceText.slice(0, 800)}`,
      rules: {
        maxAutoApproveMinor: amountMinor,
        currencyCode,
        requiresReceipt,
        allowExceptions: true,
        ...(maxDaysSinceTransaction ? { maxDaysSinceTransaction } : {}),
        ...(minEmploymentDays ? { minEmploymentDays } : {}),
        ...(requireVendorBankMatch ? { requireVendorBankMatch: true } : {}),
      },
      modelUsed: 'deterministic-extractor',
    };
  });

  app.delete<{ Params: { id: string } }>(
    '/api/v1/policies/:id',
    { schema: { tags: ['policies'] } },
    async (req) => {
      const actor = await authenticateRequest(req, deps);
      enforcePermission(actor, 'policy:retire', actor.organizationId, actor.isDemoOrg);
      if (!isUuid(req.params.id)) throw new ApiHttpError(400, 'VALIDATION_ERROR', 'Invalid policy ID.');
      const db = requireDatabase(deps.db);

      const [existing] = await db
        .select()
        .from(policies)
        .where(
          and(
            eq(policies.id, req.params.id),
            eq(policies.organizationId, actor.organizationId),
          ),
        )
        .limit(1);
      if (!existing) throw new ApiHttpError(404, 'NOT_FOUND', 'Policy not found.');

      await deactivateKnowledgeSource(
        db,
        deps.vectorStore,
        actor.organizationId,
        'policy',
        existing.id,
      ).catch(() => undefined);

      try {
        await db
          .update(policies)
          .set({ activeVersionId: null })
          .where(
            and(
              eq(policies.id, existing.id),
              eq(policies.organizationId, actor.organizationId),
            ),
          );

        await db
          .delete(policyVersions)
          .where(
            and(
              eq(policyVersions.policyId, existing.id),
              eq(policyVersions.organizationId, actor.organizationId),
            ),
          );

        await db
          .delete(policies)
          .where(
            and(
              eq(policies.id, existing.id),
              eq(policies.organizationId, actor.organizationId),
            ),
          );
      } catch {
        throw new ApiHttpError(
          409,
          'POLICY_CONFLICT',
          'This policy is referenced by existing exceptions or decisions and cannot be permanently deleted. Archive or retire it instead.',
        );
      }

      await recordAuditEvent(db, {
        organizationId: actor.organizationId,
        correlationId: req.correlationId,
        actorType: 'user',
        actorId: actor.principalId,
        action: 'policy.deleted',
        resourceType: 'policy',
        resourceId: existing.id,
        outcome: 'success',
        metadata: { code: existing.code, title: existing.title },
      });

      return { deleted: true, id: existing.id };
    },
  );
}
