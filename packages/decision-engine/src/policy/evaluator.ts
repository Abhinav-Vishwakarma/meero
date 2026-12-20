import type {
  ApprovedExceptionInput,
  EvidenceRecordInput,
  Money,
  PolicyRuleInput,
  RuleEvaluationResult,
} from '@meero/contracts';

export interface PolicyEvaluationOutput {
  activePolicies: PolicyRuleInput[];
  ruleEvaluations: RuleEvaluationResult[];
  hasViolation: boolean;
  hasMissingInfo: boolean;
  hasRegisterConflict: boolean;
  appliedExceptionIds: string[];
  missingFields: string[];
}

function calendarDaysBetweenUtc(earlier: Date, later: Date): number {
  const eUtc = Date.UTC(earlier.getUTCFullYear(), earlier.getUTCMonth(), earlier.getUTCDate());
  const lUtc = Date.UTC(later.getUTCFullYear(), later.getUTCMonth(), later.getUTCDate());
  return Math.floor((lUtc - eUtc) / (24 * 60 * 60 * 1000));
}

function findApplicableException(
  exceptions: readonly ApprovedExceptionInput[],
  params: {
    policyCode: string;
    currencyCode: string;
    amountMinor: bigint;
    now: Date;
    beneficiaryId?: string;
    forDateWindow?: boolean;
  },
): ApprovedExceptionInput | undefined {
  return exceptions.find((ex) => {
    if (ex.revoked) return false;
    if (ex.policyCode !== params.policyCode) return false;
    if (ex.currencyCode !== params.currencyCode) return false;
    if (new Date(ex.startsAt) > params.now || params.now >= new Date(ex.expiresAt)) return false;
    if (params.amountMinor > BigInt(ex.maxAmountMinor)) return false;
    // Beneficiary scoping: if exception names a beneficiary, caller MUST match it
    if (ex.beneficiaryId && ex.beneficiaryId !== params.beneficiaryId) return false;
    return true;
  });
}

export function evaluatePolicies(params: {
  category: string;
  money: Money;
  policies: readonly PolicyRuleInput[];
  exceptions: readonly ApprovedExceptionInput[];
  eligibleEvidence: readonly EvidenceRecordInput[];
  hasReceipt: boolean;
  now: Date;
  transactionDate?: string;
  employeeJoiningDate?: string;
  vendorBankVerified?: boolean;
  beneficiaryId?: string;
  exceptionRegisterStatus?: 'available' | 'unavailable' | 'conflicting';
}): PolicyEvaluationOutput {
  const {
    category,
    money,
    policies,
    exceptions,
    eligibleEvidence,
    hasReceipt,
    now,
    transactionDate,
    employeeJoiningDate,
    vendorBankVerified,
    beneficiaryId,
    exceptionRegisterStatus,
  } = params;

  // Resolve only active, effective-dated policies for this category
  const activePolicies = policies.filter((p) => {
    if (p.status !== 'active' || p.category !== category) return false;
    const effectiveFrom = new Date(p.effectiveFrom);
    if (effectiveFrom > now) return false;
    if (p.effectiveTo && new Date(p.effectiveTo) <= now) return false;
    return true;
  });

  const ruleEvaluations: RuleEvaluationResult[] = [];
  const appliedExceptionIds: string[] = [];
  const missingFieldsSet = new Set<string>();
  let hasViolation = false;
  let hasMissingInfo = false;
  let hasRegisterConflict = exceptionRegisterStatus === 'conflicting';

  if (activePolicies.length === 0) {
    missingFieldsSet.add('active_policy');
    return {
      activePolicies: [],
      ruleEvaluations: [],
      hasViolation: false,
      hasMissingInfo: true,
      hasRegisterConflict,
      appliedExceptionIds: [],
      missingFields: Array.from(missingFieldsSet),
    };
  }

  const amountMinor = BigInt(money.amountMinor);

  for (const policy of activePolicies) {
    // 1. Required receipt / authoritative evidence
    if (policy.requiresReceipt && !hasReceipt) {
      hasMissingInfo = true;
      missingFieldsSet.add('receipt');
      ruleEvaluations.push({
        policyVersionId: policy.policyVersionId,
        policyCode: policy.policyCode,
        ruleCode: 'REQUIRED_RECEIPT',
        outcome: 'needs_info',
        reasonCode: 'MISSING_REQUIRED_EVIDENCE',
        message: `Policy ${policy.policyCode} requires a verified receipt or authoritative record.`,
      });
    } else if (policy.requiresReceipt) {
      ruleEvaluations.push({
        policyVersionId: policy.policyVersionId,
        policyCode: policy.policyCode,
        ruleCode: 'REQUIRED_RECEIPT',
        outcome: 'pass',
        reasonCode: 'EVIDENCE_PRESENT',
        message: `Required supporting evidence verified for ${policy.policyCode}.`,
      });
    }

    // 2. Explicit required evidence source types
    for (const reqType of policy.requiredEvidenceTypes) {
      const present = eligibleEvidence.some((e) => e.sourceType === reqType);
      if (!present) {
        hasMissingInfo = true;
        missingFieldsSet.add(`evidence:${reqType}`);
        ruleEvaluations.push({
          policyVersionId: policy.policyVersionId,
          policyCode: policy.policyCode,
          ruleCode: `REQ_SOURCE_${reqType.toUpperCase()}`,
          outcome: 'needs_info',
          reasonCode: 'MISSING_REQUIRED_EVIDENCE',
          message: `Missing required evidence source type: ${reqType}.`,
        });
      }
    }

    // 3. Date-window rule (e.g., 14-calendar-day refund policy)
    if (policy.maxDaysSinceTransaction !== undefined) {
      if (!transactionDate) {
        hasMissingInfo = true;
        missingFieldsSet.add('purchase_date');
        ruleEvaluations.push({
          policyVersionId: policy.policyVersionId,
          policyCode: policy.policyCode,
          ruleCode: 'DATE_WINDOW',
          outcome: 'needs_info',
          reasonCode: 'MISSING_TRANSACTION_DATE',
          message: `Policy ${policy.policyCode} requires purchase/transaction date to verify ${policy.maxDaysSinceTransaction}-day window.`,
        });
      } else {
        const txnDt = new Date(transactionDate);
        const daysElapsed = calendarDaysBetweenUtc(txnDt, now);
        if (daysElapsed <= policy.maxDaysSinceTransaction) {
          ruleEvaluations.push({
            policyVersionId: policy.policyVersionId,
            policyCode: policy.policyCode,
            ruleCode: 'DATE_WINDOW',
            outcome: 'pass',
            reasonCode: 'WITHIN_DATE_WINDOW',
            message: `Transaction is day ${daysElapsed} (within ${policy.maxDaysSinceTransaction}-day window for ${policy.policyCode}).`,
          });
        } else if (exceptionRegisterStatus === 'conflicting') {
          hasRegisterConflict = true;
          ruleEvaluations.push({
            policyVersionId: policy.policyVersionId,
            policyCode: policy.policyCode,
            ruleCode: 'DATE_WINDOW',
            outcome: 'conflict',
            reasonCode: 'CONFLICTING_AUTHORITATIVE_RECORDS',
            message: `Day ${daysElapsed} exceeds ${policy.maxDaysSinceTransaction}-day window and authoritative exception records conflict.`,
          });
        } else if (exceptionRegisterStatus === 'unavailable') {
          hasMissingInfo = true;
          missingFieldsSet.add('exception_register');
          ruleEvaluations.push({
            policyVersionId: policy.policyVersionId,
            policyCode: policy.policyCode,
            ruleCode: 'DATE_WINDOW',
            outcome: 'needs_info',
            reasonCode: 'EXCEPTION_REGISTER_UNAVAILABLE',
            message: `Day ${daysElapsed} exceeds ${policy.maxDaysSinceTransaction}-day window, but the exception register is unavailable for verification.`,
          });
        } else {
          const validEx = findApplicableException(exceptions, {
            policyCode: policy.policyCode,
            currencyCode: money.currencyCode,
            amountMinor,
            now,
            forDateWindow: true,
            ...(beneficiaryId ? { beneficiaryId } : {}),
          });
          if (validEx) {
            if (!appliedExceptionIds.includes(validEx.id)) appliedExceptionIds.push(validEx.id);
            ruleEvaluations.push({
              policyVersionId: policy.policyVersionId,
              policyCode: policy.policyCode,
              ruleCode: 'DATE_WINDOW',
              outcome: 'pass',
              reasonCode: 'APPROVED_EXCEPTION',
              message: `Day ${daysElapsed} exceeds ${policy.maxDaysSinceTransaction}-day window, covered by verified exception ${validEx.id}.`,
            });
          } else {
            hasViolation = true;
            ruleEvaluations.push({
              policyVersionId: policy.policyVersionId,
              policyCode: policy.policyCode,
              ruleCode: 'DATE_WINDOW',
              outcome: 'fail',
              reasonCode: 'REFUND_WINDOW_EXCEEDED',
              message: `Day ${daysElapsed} exceeds policy ${policy.policyCode} maximum window of ${policy.maxDaysSinceTransaction} calendar days without a valid exception.`,
            });
          }
        }
      }
    }

    // 4. Employee tenure / joining-date eligibility rule
    if (policy.minEmploymentDays !== undefined && policy.minEmploymentDays > 0) {
      if (!employeeJoiningDate) {
        hasMissingInfo = true;
        missingFieldsSet.add('employee_joining_date');
        ruleEvaluations.push({
          policyVersionId: policy.policyVersionId,
          policyCode: policy.policyCode,
          ruleCode: 'EMPLOYMENT_TENURE',
          outcome: 'needs_info',
          reasonCode: 'MISSING_JOINING_DATE',
          message: `Policy ${policy.policyCode} requires employee joining date to check ${policy.minEmploymentDays}-day eligibility.`,
        });
      } else {
        const daysEmployed = calendarDaysBetweenUtc(new Date(employeeJoiningDate), now);
        if (daysEmployed < policy.minEmploymentDays) {
          hasViolation = true;
          ruleEvaluations.push({
            policyVersionId: policy.policyVersionId,
            policyCode: policy.policyCode,
            ruleCode: 'EMPLOYMENT_TENURE',
            outcome: 'fail',
            reasonCode: 'EMPLOYEE_NOT_ELIGIBLE',
            message: `Employee tenure (${daysEmployed} days) is below required ${policy.minEmploymentDays} days.`,
          });
        } else {
          ruleEvaluations.push({
            policyVersionId: policy.policyVersionId,
            policyCode: policy.policyCode,
            ruleCode: 'EMPLOYMENT_TENURE',
            outcome: 'pass',
            reasonCode: 'EMPLOYEE_ELIGIBLE',
            message: `Employee tenure (${daysEmployed} days) meets eligibility requirement.`,
          });
        }
      }
    }

    // 5. Vendor bank account verification rule
    if (policy.requireVendorBankMatch) {
      if (vendorBankVerified === undefined) {
        hasMissingInfo = true;
        missingFieldsSet.add('vendor_bank_verification');
        ruleEvaluations.push({
          policyVersionId: policy.policyVersionId,
          policyCode: policy.policyCode,
          ruleCode: 'VENDOR_BANK_VERIFICATION',
          outcome: 'needs_info',
          reasonCode: 'MISSING_VENDOR_BANK_VERIFICATION',
          message: `Policy ${policy.policyCode} requires independent vendor bank account verification.`,
        });
      } else if (!vendorBankVerified) {
        hasViolation = true;
        ruleEvaluations.push({
          policyVersionId: policy.policyVersionId,
          policyCode: policy.policyCode,
          ruleCode: 'VENDOR_BANK_VERIFICATION',
          outcome: 'fail',
          reasonCode: 'UNVERIFIED_VENDOR_BANK_CHANGE',
          message: `Vendor bank account change has not passed independent dual-approval verification.`,
        });
      } else {
        ruleEvaluations.push({
          policyVersionId: policy.policyVersionId,
          policyCode: policy.policyCode,
          ruleCode: 'VENDOR_BANK_VERIFICATION',
          outcome: 'pass',
          reasonCode: 'VENDOR_BANK_VERIFIED',
          message: `Vendor bank account matches verified register.`,
        });
      }
    }

    // 6. Currency match
    if (policy.currencyCode !== money.currencyCode) {
      hasMissingInfo = true;
      missingFieldsSet.add('currency_code');
      ruleEvaluations.push({
        policyVersionId: policy.policyVersionId,
        policyCode: policy.policyCode,
        ruleCode: 'CURRENCY_MATCH',
        outcome: 'needs_info',
        reasonCode: 'CURRENCY_MISMATCH',
        message: `Policy ${policy.policyCode} is denominated in ${policy.currencyCode}, not ${money.currencyCode}.`,
      });
      continue;
    }

    // 7. Monetary limit check (exact integer minor units)
    const limitMinor = BigInt(policy.maxAmountMinor);
    if (amountMinor > limitMinor) {
      if (exceptionRegisterStatus === 'conflicting') {
        hasRegisterConflict = true;
        ruleEvaluations.push({
          policyVersionId: policy.policyVersionId,
          policyCode: policy.policyCode,
          ruleCode: 'MONETARY_LIMIT',
          outcome: 'conflict',
          reasonCode: 'CONFLICTING_AUTHORITATIVE_RECORDS',
          message: `Amount exceeds limit and exception records conflict.`,
        });
      } else if (exceptionRegisterStatus === 'unavailable') {
        hasMissingInfo = true;
        missingFieldsSet.add('exception_register');
        ruleEvaluations.push({
          policyVersionId: policy.policyVersionId,
          policyCode: policy.policyCode,
          ruleCode: 'MONETARY_LIMIT',
          outcome: 'needs_info',
          reasonCode: 'EXCEPTION_REGISTER_UNAVAILABLE',
          message: `Amount exceeds base limit and exception register is unavailable.`,
        });
      } else {
        const validException = findApplicableException(exceptions, {
          policyCode: policy.policyCode,
          currencyCode: money.currencyCode,
          amountMinor,
          now,
          ...(beneficiaryId ? { beneficiaryId } : {}),
        });
        if (validException) {
          if (!appliedExceptionIds.includes(validException.id)) {
            appliedExceptionIds.push(validException.id);
          }
          ruleEvaluations.push({
            policyVersionId: policy.policyVersionId,
            policyCode: policy.policyCode,
            ruleCode: 'MONETARY_LIMIT',
            outcome: 'pass',
            reasonCode: 'APPROVED_EXCEPTION',
            message: `Amount exceeds base limit for ${policy.policyCode} but is covered by active approved exception.`,
          });
        } else {
          hasViolation = true;
          ruleEvaluations.push({
            policyVersionId: policy.policyVersionId,
            policyCode: policy.policyCode,
            ruleCode: 'MONETARY_LIMIT',
            outcome: 'fail',
            reasonCode: 'POLICY_LIMIT_EXCEEDED',
            message: `Amount exceeds policy ${policy.policyCode} maximum limit without an active exception.`,
          });
        }
      }
    } else {
      ruleEvaluations.push({
        policyVersionId: policy.policyVersionId,
        policyCode: policy.policyCode,
        ruleCode: 'MONETARY_LIMIT',
        outcome: 'pass',
        reasonCode: 'WITHIN_POLICY_LIMIT',
        message: `Amount is within policy ${policy.policyCode} limit.`,
      });
    }
  }

  return {
    activePolicies,
    ruleEvaluations,
    hasViolation,
    hasMissingInfo,
    hasRegisterConflict,
    appliedExceptionIds,
    missingFields: Array.from(missingFieldsSet),
  };
}
