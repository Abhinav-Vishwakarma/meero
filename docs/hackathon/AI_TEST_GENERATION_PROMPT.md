# AI Test Generation Prompt

The authenticated page at `/developer/judge` creates a configuration-specific version of this prompt without calling an AI model. Copy it from the page to preserve the selected count, outcome distribution, scenarios, difficulty, and paired-case count.

```text
Return strictly one valid JSON object. Do not use Markdown fences or commentary.
Create N fully self-contained fictional Meero cases in {"cases":[{"request":{...},"expected":{"decision":"..."}}]}.
Use only customer_refund, expense_reimbursement, vendor_payment_authorization, employee_tenure_eligibility, and policy_exception_verification. Do not create leave, access, or manager-approval cases.
Each request requires UUID requestId and organizationId, category, actionType, targetResource, money {amountMinor integer,currencyCode ISO-4217}, requesterMessage, and may include claims, evidence, policies, exceptions, evaluatedAt, transactionDate, employeeJoiningDate, vendorBankVerified, beneficiaryId, exceptionRegisterStatus.
Evidence fields are only versionId UUID, sourceType system_ledger|signed_document|verified_upload|email|api|requester_claim, scanStatus pending|verified|quarantined|rejected, label, facts {amountMinor,currencyCode,approvedByRole,receiptPresent,referenceId,status}. Requester claims are not authoritative.
Policy fields are only policyVersionId UUID, policyCode, category, status draft|active|retired, effectiveFrom, effectiveTo?, maxAmountMinor, currencyCode, requiresReceipt, requiredEvidenceTypes, maxDaysSinceTransaction?, minEmploymentDays?, requireVendorBankMatch?.
Exception fields are only id UUID, policyCode, maxAmountMinor, currencyCode, startsAt, expiresAt, revoked, beneficiaryId?, scope org|department|beneficiary?.
Use ISO-8601 UTC timestamps and integer minor-unit money. Ensure every UUID requestId is unique. Keep expected decision/reason metadata outside request: it is never sent to the evaluator. Create paired cases with identical requester wording but changed authoritative evidence only. Do not add PDFs, URLs, files, database records, or undocumented fields.
```

The page supplies the final exact requested distribution. Expected answers are metadata for scoring, never evaluator input.
