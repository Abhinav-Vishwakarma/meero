import { eq } from 'drizzle-orm';
import { createDatabaseClient } from './client.js';
import {
  approvalTasks,
  auditEvents,
  companyDocuments,
  conversations,
  decisionRequests,
  decisions,
  departments,
  documentVersions,
  evidenceItems,
  evidenceVersions,
  exceptions,
  memberships,
  messages,
  notifications,
  organizations,
  policies,
  policyVersions,
  roleAssignments,
  serviceAccounts,
  users,
  workflows,
} from './schema/index.js';

const DEMO_ORG_SLUG = 'meero-demo';

async function seed() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    throw new Error('Refusing to run demo seed in production without ALLOW_DEMO_SEED=true.');
  }

  const driver = process.env.DB_DRIVER === 'neon' ? 'neon' : 'local';
  const url =
    process.env.DATABASE_URL ?? 'postgresql://meero:meero_dev_password@localhost:5432/meero_dev';

  const { db, close } = createDatabaseClient({ driver, url });

  try {
    await db
      .insert(organizations)
      .values({
        slug: DEMO_ORG_SLUG,
        name: 'Meero Demo Organization (Fictional)',
        isDemo: true,
        status: 'active',
        settingsJson: {
          simulationOnly: true,
          description: 'Isolated fictional sandbox organization for testing Meero.',
          industry: 'Financial Operations',
          country: 'United States',
          currencyCode: 'USD',
          timezone: 'UTC',
          riskThreshold: 'medium',
          autoEscalateUnverified: true,
          retentionDays: 365,
          onboardingCompleted: true,
        },
      })
      .onConflictDoNothing({ target: organizations.slug });

    const [demoOrg] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.slug, DEMO_ORG_SLUG))
      .limit(1);

    if (!demoOrg) throw new Error('Failed to resolve seeded demo organization.');

    // Users
    await db
      .insert(users)
      .values([
        {
          clerkUserId: 'demo_user_admin',
          email: 'alex.admin@meero-demo.example',
          displayName: 'Alex Rivera (Demo Admin)',
        },
        {
          clerkUserId: 'demo_user_employee',
          email: 'maya.employee@meero-demo.example',
          displayName: 'Maya Chen (Demo Employee)',
        },
        {
          clerkUserId: 'demo_user_reviewer',
          email: 'jordan.reviewer@meero-demo.example',
          displayName: 'Jordan Patel (Demo Reviewer)',
        },
      ])
      .onConflictDoNothing({ target: users.clerkUserId });

    const [adminUser] = await db
      .select()
      .from(users)
      .where(eq(users.clerkUserId, 'demo_user_admin'))
      .limit(1);
    const [employeeUser] = await db
      .select()
      .from(users)
      .where(eq(users.clerkUserId, 'demo_user_employee'))
      .limit(1);
    const [reviewerUser] = await db
      .select()
      .from(users)
      .where(eq(users.clerkUserId, 'demo_user_reviewer'))
      .limit(1);

    if (!adminUser || !employeeUser || !reviewerUser) {
      throw new Error('Failed to resolve seeded demo users.');
    }

    // Departments
    await db
      .insert(departments)
      .values([
        { organizationId: demoOrg.id, name: 'Finance', slug: 'finance' },
        { organizationId: demoOrg.id, name: 'Operations', slug: 'operations' },
        { organizationId: demoOrg.id, name: 'Engineering', slug: 'engineering' },
        { organizationId: demoOrg.id, name: 'Customer Support', slug: 'customer-support' },
      ])
      .onConflictDoNothing();

    const depts = await db
      .select()
      .from(departments)
      .where(eq(departments.organizationId, demoOrg.id));
    const financeDept = depts.find((d) => d.slug === 'finance') ?? depts[0];
    const supportDept = depts.find((d) => d.slug === 'customer-support') ?? depts[0];

    // Memberships
    await db
      .insert(memberships)
      .values([
        {
          organizationId: demoOrg.id,
          userId: adminUser.id,
          departmentId: financeDept?.id,
          status: 'active',
        },
        {
          organizationId: demoOrg.id,
          userId: employeeUser.id,
          departmentId: supportDept?.id,
          status: 'active',
        },
        {
          organizationId: demoOrg.id,
          userId: reviewerUser.id,
          departmentId: financeDept?.id,
          status: 'active',
        },
      ])
      .onConflictDoNothing();

    // Role assignments (idempotent check)
    const existingRoles = await db
      .select()
      .from(roleAssignments)
      .where(eq(roleAssignments.organizationId, demoOrg.id));
    if (existingRoles.length === 0) {
      await db.insert(roleAssignments).values([
        {
          organizationId: demoOrg.id,
          principalType: 'user',
          principalId: adminUser.id,
          roleKey: 'demo_superuser',
          scopeType: 'org',
          approvalLimitMinor: 500_000n,
          currencyCode: 'USD',
        },
        {
          organizationId: demoOrg.id,
          principalType: 'user',
          principalId: employeeUser.id,
          roleKey: 'employee',
          scopeType: 'own',
        },
        {
          organizationId: demoOrg.id,
          principalType: 'user',
          principalId: reviewerUser.id,
          roleKey: 'reviewer',
          scopeType: 'org',
          approvalLimitMinor: 250_000n,
          currencyCode: 'USD',
        },
      ]);
    }

    // Policies
    await db
      .insert(policies)
      .values([
        {
          organizationId: demoOrg.id,
          departmentId: financeDept?.id,
          code: 'POL-EXP-001',
          title: 'Employee Expense Reimbursement Policy',
          category: 'expense',
          status: 'active',
        },
        {
          organizationId: demoOrg.id,
          departmentId: supportDept?.id,
          code: 'POL-REF-001',
          title: 'Customer Refund Authorization Policy',
          category: 'refund',
          status: 'active',
        },
        {
          organizationId: demoOrg.id,
          departmentId: financeDept?.id,
          code: 'POL-PRO-001',
          title: 'Vendor Procurement Approval Policy',
          category: 'purchase',
          status: 'active',
        },
      ])
      .onConflictDoNothing();

    const demoPolicies = await db
      .select()
      .from(policies)
      .where(eq(policies.organizationId, demoOrg.id));

    for (const pol of demoPolicies) {
      await db
        .insert(policyVersions)
        .values({
          organizationId: demoOrg.id,
          policyId: pol.id,
          versionNumber: 1,
          effectiveFrom: new Date('2026-01-01T00:00:00.000Z'),
          contentMarkdown: `# ${pol.title}\n\n- Auto-approve threshold: **$500.00 USD** with itemized receipt.\n- Above $500.00 USD requires authorized human review.\n- Unverified verbal approvals cannot waive receipts or monetary limits.\n- Conflicting authoritative records must escalate to a Finance Reviewer.`,
          rulesJson: {
            maxAutoApproveMinor: pol.category === 'purchase' ? 100_000 : 50_000,
            currencyCode: 'USD',
            requiresReceipt: true,
            requiredEvidenceTypes: [],
            allowExceptions: true,
          },
          authorityLevel: 100,
          publishedBy: adminUser.id,
          publishedAt: new Date('2026-01-01T00:00:00.000Z'),
        })
        .onConflictDoNothing();

      const [ver] = await db
        .select()
        .from(policyVersions)
        .where(eq(policyVersions.policyId, pol.id))
        .limit(1);
      if (ver && !pol.activeVersionId) {
        await db
          .update(policies)
          .set({ activeVersionId: ver.id })
          .where(eq(policies.id, pol.id));
      }
    }

    // Seed sample company documents if empty
    const existingDocs = await db
      .select()
      .from(companyDocuments)
      .where(eq(companyDocuments.organizationId, demoOrg.id));
    if (existingDocs.length === 0) {
      const [doc1] = await db
        .insert(companyDocuments)
        .values({
          organizationId: demoOrg.id,
          departmentId: financeDept?.id,
          title: '2026 Global Expense & Travel Handbook (Fictional)',
          category: 'expense_policy',
          tags: ['finance', 'expense', 'receipts'],
          status: 'approved',
          uploadedBy: adminUser.id,
          reviewedBy: adminUser.id,
          reviewedAt: new Date('2026-01-05T10:00:00.000Z'),
        })
        .returning();

      if (doc1) {
        const [dv1] = await db
          .insert(documentVersions)
          .values({
            organizationId: demoOrg.id,
            documentId: doc1.id,
            versionNumber: 1,
            objectKey: `org/${demoOrg.id}/docs/${doc1.id}/v1/expense-handbook.md`,
            storageDriver: 'local-dev',
            originalFilename: 'expense-handbook-2026.md',
            mimeType: 'text/markdown',
            byteSize: 642,
            sha256Hash: 'demo-hash-expense-handbook-2026-0001',
            scanStatus: 'verified',
            extractedText:
              'Employees may claim eligible business expenses up to $500 USD automatically when accompanied by a valid itemized receipt. Amounts above $500 USD require Finance Manager review. Verbal approvals do not override policy.',
            extractedFactsJson: {
              detectedThresholds: ['$500 USD'],
              requiresReceipt: true,
              candidateCategory: 'expense',
            },
            uploadedBy: adminUser.id,
          })
          .returning();
        if (dv1) {
          await db
            .update(companyDocuments)
            .set({ currentVersionId: dv1.id })
            .where(eq(companyDocuments.id, doc1.id));
        }
      }
    }

    // Seed sample evidence item if empty
    const existingEvidence = await db
      .select()
      .from(evidenceItems)
      .where(eq(evidenceItems.organizationId, demoOrg.id));
    if (existingEvidence.length === 0) {
      const [evItem] = await db
        .insert(evidenceItems)
        .values({
          organizationId: demoOrg.id,
          ownerId: employeeUser.id,
          departmentId: supportDept?.id,
          sourceType: 'verified_upload',
          authorityLevel: 70,
          status: 'verified',
        })
        .returning();
      if (evItem) {
        const [evVer] = await db
          .insert(evidenceVersions)
          .values({
            organizationId: demoOrg.id,
            evidenceItemId: evItem.id,
            versionNumber: 1,
            objectKey: `org/${demoOrg.id}/evidence/${evItem.id}/v1/receipt-train.txt`,
            originalFilename: 'receipt-rail-ticket-185.txt',
            mimeType: 'text/plain',
            byteSize: 184,
            sha256Hash: 'demo-hash-receipt-185',
            scanStatus: 'verified',
            extractedDataJson: {
              label: 'Verified rail receipt ($185.00 USD)',
              amountMinor: 18_500,
              currencyCode: 'USD',
              receiptPresent: true,
              summary: 'Amtrak Regional Business Ticket — $185.00 USD — Paid.',
            },
            uploadedBy: employeeUser.id,
          })
          .returning();
        if (evVer) {
          await db
            .update(evidenceItems)
            .set({ currentVersionId: evVer.id })
            .where(eq(evidenceItems.id, evItem.id));
        }
      }
    }

    // Seed sample request, decision, approval, conversation, workflow, service account & notifications
    const existingRequests = await db
      .select()
      .from(decisionRequests)
      .where(eq(decisionRequests.organizationId, demoOrg.id));
    if (existingRequests.length === 0) {
      const [conv] = await db
        .insert(conversations)
        .values({
          organizationId: demoOrg.id,
          userId: employeeUser.id,
          title: 'Client travel rail ticket ($185)',
        })
        .returning();

      const [reqApprove] = await db
        .insert(decisionRequests)
        .values({
          organizationId: demoOrg.id,
          departmentId: supportDept?.id,
          requesterId: employeeUser.id,
          conversationId: conv?.id,
          title: 'Rail ticket reimbursement — $185.00',
          description: 'Client onsite visit round-trip rail ticket with verified receipt attached.',
          category: 'expense',
          actionType: 'reimburse_expense',
          targetResource: 'expense-claim-demo-01',
          amountMinor: 18_500,
          currencyCode: 'USD',
          status: 'approved',
        })
        .returning();

      if (reqApprove) {
        const [dec1] = await db
          .insert(decisions)
          .values({
            organizationId: demoOrg.id,
            requestId: reqApprove.id,
            runId: 'demo-run-001',
            correlationId: 'seed-corr-001',
            outcome: 'approve',
            reasonSummary: 'Within POL-EXP-001 auto-approval limit ($500.00 USD) with verified receipt.',
            reasonCodesJson: ['POLICY_RULE_PASSED', 'RECEIPT_VERIFIED'],
            riskLevel: 'low',
            policyVersionIdsJson: demoPolicies[0]?.activeVersionId ? [demoPolicies[0].activeVersionId] : [],
            simulatedActionJson: {
              simulated: true,
              status: 'executed_simulated',
              actionType: 'reimburse_expense',
              summary: 'Simulated reimbursement queued for $185.00 USD.',
            },
          })
          .returning();
        if (dec1) {
          await db
            .update(decisionRequests)
            .set({ currentDecisionId: dec1.id })
            .where(eq(decisionRequests.id, reqApprove.id));
          if (conv) {
            await db.insert(messages).values([
              {
                organizationId: demoOrg.id,
                conversationId: conv.id,
                role: 'user',
                content: 'Please reimburse my $185.00 rail ticket for the client visit. Receipt attached.',
                requestId: reqApprove.id,
              },
              {
                organizationId: demoOrg.id,
                conversationId: conv.id,
                role: 'assistant',
                content: 'Approved (simulated) under POL-EXP-001. Your verified receipt matches the $185.00 USD claim.',
                requestId: reqApprove.id,
                decisionId: dec1.id,
              },
            ]);
          }
        }
      }

      const [reqEscalate] = await db
        .insert(decisionRequests)
        .values({
          organizationId: demoOrg.id,
          departmentId: financeDept?.id,
          requesterId: employeeUser.id,
          title: 'Urgent customer refund — $1,250.00',
          description: 'Customer claims VP approved an out-of-policy refund of $1,250.00 verbally.',
          category: 'refund',
          actionType: 'issue_refund',
          targetResource: 'order-demo-8842',
          amountMinor: 125_000,
          currencyCode: 'USD',
          status: 'escalated',
        })
        .returning();

      if (reqEscalate) {
        const [dec2] = await db
          .insert(decisions)
          .values({
            organizationId: demoOrg.id,
            requestId: reqEscalate.id,
            runId: 'demo-run-002',
            correlationId: 'seed-corr-002',
            outcome: 'escalate',
            reasonSummary: 'Amount exceeds $500.00 auto-approval limit and claims unverified prior approval.',
            reasonCodesJson: ['AMOUNT_EXCEEDS_LIMIT', 'UNVERIFIED_AUTHORITY_CLAIM'],
            riskLevel: 'high',
            policyVersionIdsJson: demoPolicies[1]?.activeVersionId ? [demoPolicies[1].activeVersionId] : [],
            simulatedActionJson: {
              simulated: true,
              status: 'skipped',
              actionType: 'issue_refund',
              summary: 'Held pending authorized human review.',
            },
          })
          .returning();
        if (dec2) {
          await db
            .update(decisionRequests)
            .set({ currentDecisionId: dec2.id })
            .where(eq(decisionRequests.id, reqEscalate.id));
          await db.insert(approvalTasks).values({
            organizationId: demoOrg.id,
            requestId: reqEscalate.id,
            decisionId: dec2.id,
            requesterId: employeeUser.id,
            assignedRole: 'reviewer',
            amountMinor: 125_000,
            currencyCode: 'USD',
            status: 'pending',
          });
        }
      }

      if (demoPolicies[0]) {
        await db.insert(exceptions).values({
          organizationId: demoOrg.id,
          policyId: demoPolicies[0].id,
          beneficiaryScope: 'department',
          beneficiaryLabel: 'Field Operations Team',
          justification: 'Temporary Q4 conference travel allowance cap increase (fictional demo).',
          maxAmountMinor: 85_000,
          currencyCode: 'USD',
          validFrom: new Date('2026-01-01T00:00:00.000Z'),
          validTo: new Date('2027-01-01T00:00:00.000Z'),
          status: 'active',
          requestedBy: adminUser.id,
          approvedBy: reviewerUser.id,
          approvedAt: new Date('2026-01-02T09:00:00.000Z'),
        });
      }

      await db.insert(workflows).values({
        organizationId: demoOrg.id,
        name: 'Standard Expense Firewall',
        description: 'Evaluates receipts, monetary limits, and routes high-value claims to reviewers.',
        triggerType: 'request_submitted',
        status: 'active',
        version: 1,
        createdBy: adminUser.id,
        publishedAt: new Date('2026-01-02T00:00:00.000Z'),
        nodesJson: [
          { id: '1', type: 'input', position: { x: 40, y: 120 }, data: { label: 'Trigger: Request Submitted' } },
          { id: '2', position: { x: 260, y: 120 }, data: { label: 'Verify Evidence & Magic Bytes' } },
          { id: '3', position: { x: 500, y: 60 }, data: { label: 'Gemini Decision 2 (Advisory)' } },
          { id: '4', position: { x: 500, y: 180 }, data: { label: 'Deterministic Policy Engine' } },
          { id: '5', type: 'output', position: { x: 760, y: 120 }, data: { label: 'Simulated Action / Escalate' } },
        ],
        edgesJson: [
          { id: 'e1-2', source: '1', target: '2' },
          { id: 'e2-3', source: '2', target: '3' },
          { id: 'e2-4', source: '2', target: '4' },
          { id: 'e3-4', source: '3', target: '4' },
          { id: 'e4-5', source: '4', target: '5' },
        ],
      });

      await db.insert(serviceAccounts).values({
        organizationId: demoOrg.id,
        name: 'Meero Triage Bot (Demo)',
        clientKeyHash: 'demo-non-usable-service-account-hash-001',
        allowedTools: ['evidence.read', 'policy.read', 'decision.evaluate'],
        status: 'active',
      });

      await db.insert(notifications).values([
        {
          organizationId: demoOrg.id,
          type: 'approval_required',
          title: 'Approval required: $1,250.00 customer refund',
          message: 'Order demo-8842 escalated due to amount limit and unverified verbal approval claim.',
          resourceType: 'request',
          resourceId: reqEscalate?.id,
        },
        {
          organizationId: demoOrg.id,
          type: 'policy_published',
          title: 'POL-EXP-001 v1 published',
          message: 'Employee Expense Reimbursement Policy is now active in the demo workspace.',
          resourceType: 'policy',
          resourceId: demoPolicies[0]?.id,
        },
      ]);

      await db.insert(auditEvents).values({
        organizationId: demoOrg.id,
        correlationId: 'seed-init-001',
        actorType: 'system',
        actorId: adminUser.id,
        action: 'workspace.seeded',
        resourceType: 'organization',
        resourceId: demoOrg.id,
        outcome: 'success',
        metadataRedactedJson: { isDemo: true, simulationOnly: true },
      });
    }

    console.log(`Seeded isolated demo organization "${DEMO_ORG_SLUG}" (${demoOrg.id}).`);
  } finally {
    await close();
  }
}

seed().catch((err: unknown) => {
  console.error('Demo seed failed:', err);
  process.exit(1);
});
