'use client';

import type { DecisionEvaluationOutput } from '@meero/contracts';
import { DecisionSummaryCard } from '@meero/ui';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2, Loader2, ShieldAlert, X } from 'lucide-react';
import React, { useState } from 'react';
import { apiFetch } from '@/lib/api-client';
import { RecordSelector, type SelectableRecord } from './record-selector';

export type WorkflowKind = 'refund' | 'expense' | 'payment';

interface DecisionWorkflowCardProps {
  kind: WorkflowKind;
  onClose: () => void;
  onCompleted?: (summary: string, result: DecisionEvaluationOutput) => void;
}

/**
 * Structured chat workflow card for /refund, /expense, and /payment.
 * Fetches verified company records via ordinary REST APIs and submits directly
 * to the deterministic request/decision pipeline (ZERO generative AI calls).
 */
export function DecisionWorkflowCard({
  kind,
  onClose,
  onCompleted,
}: DecisionWorkflowCardProps): React.ReactElement {
  // Parent entity selection
  const [customer, setCustomer] = useState<SelectableRecord | null>(null);
  const [transaction, setTransaction] = useState<SelectableRecord | null>(null);
  const [employee, setEmployee] = useState<SelectableRecord | null>(null);
  const [vendor, setVendor] = useState<SelectableRecord | null>(null);
  const [invoice, setInvoice] = useState<SelectableRecord | null>(null);

  // Request fields
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<'USD' | 'INR'>('USD');
  const [reason, setReason] = useState('');
  const [claimedAuth, setClaimedAuth] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('travel');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().slice(0, 10));
  const [bankRefInput, setBankRefInput] = useState('');
  const [step, setStep] = useState<'form' | 'preview' | 'done'>('form');
  const [result, setResult] = useState<DecisionEvaluationOutput | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSelectCustomer = (c: SelectableRecord | null) => {
    setCustomer(c);
    setTransaction(null); // Clear incompatible dependent selection
  };

  const handleSelectVendor = (v: SelectableRecord | null) => {
    setVendor(v);
    setInvoice(null); // Clear incompatible dependent selection
    if (v?.dataJson.bank_account_reference) {
      setBankRefInput(String(v.dataJson.bank_account_reference));
    }
  };

  const handleSelectTransaction = (tx: SelectableRecord | null) => {
    setTransaction(tx);
    if (tx?.dataJson.amount_minor !== undefined) {
      setAmount((Number(tx.dataJson.amount_minor) / 100).toFixed(2));
    }
    if (tx?.dataJson.currency_code === 'INR' || tx?.dataJson.currency_code === 'USD') {
      setCurrency(tx.dataJson.currency_code);
    }
  };

  const handleSelectInvoice = (inv: SelectableRecord | null) => {
    setInvoice(inv);
    if (inv?.dataJson.amount_minor !== undefined) {
      setAmount((Number(inv.dataJson.amount_minor) / 100).toFixed(2));
    }
    if (inv?.dataJson.currency_code === 'INR' || inv?.dataJson.currency_code === 'USD') {
      setCurrency(inv.dataJson.currency_code);
    }
  };

  const verifiedVendorBankRef = vendor?.dataJson.bank_account_reference
    ? String(vendor.dataJson.bank_account_reference)
    : null;
  const bankRefMismatch =
    kind === 'payment' &&
    Boolean(verifiedVendorBankRef) &&
    Boolean(bankRefInput.trim()) &&
    bankRefInput.trim() !== verifiedVendorBankRef;

  const submitMutation = useMutation({
    mutationFn: async () => {
      const amountMinor = Math.max(0, Math.round(Number.parseFloat(amount || '0') * 100));
      const category = kind === 'payment' ? 'payment_verification' : kind;
      const targetResource =
        kind === 'refund'
          ? transaction?.externalId ?? customer?.externalId ?? 'customer-refund'
          : kind === 'expense'
            ? employee?.externalId ?? 'employee-expense'
            : invoice?.externalId ?? vendor?.externalId ?? 'vendor-payment';

      const descriptionParts = [
        reason.trim() || `${kind} request submitted via chat workflow`,
        claimedAuth.trim() ? `Claimed authorization: ${claimedAuth.trim()}` : '',
        kind === 'expense' ? `Expense category: ${expenseCategory}, date: ${expenseDate}` : '',
        kind === 'payment' && bankRefInput.trim()
          ? `Requested bank ref: ${bankRefInput.trim()}${bankRefMismatch ? ' (MISMATCH vs verified vendor record)' : ''}`
          : '',
      ].filter(Boolean);

      return apiFetch<{
        id: string;
        decision?: DecisionEvaluationOutput;
        latestDecision?: DecisionEvaluationOutput;
      }>('/api/v1/requests', {
        method: 'POST',
        body: {
          title:
            kind === 'refund'
              ? `Refund · ${targetResource}`
              : kind === 'expense'
                ? `Expense (${expenseCategory}) · ${targetResource}`
                : `Vendor Payment · ${targetResource}`,
          description: descriptionParts.join(' | '),
          category,
          amountMinor,
          currencyCode: currency,
          targetResource,
          submitImmediately: true,
        },
      });
    },
    onSuccess: (res) => {
      setError(null);
      const evalOut = res.decision ?? res.latestDecision ?? null;
      if (evalOut) {
        setResult(evalOut);
        onCompleted?.(`Submitted ${kind} request (${evalOut.decision})`, evalOut);
      }
      setStep('done');
    },
    onError: (e: unknown) => {
      setError(e instanceof Error ? e.message : 'Unable to submit request.');
    },
  });

  const title =
    kind === 'refund'
      ? 'Evaluate Customer Refund (/refund)'
      : kind === 'expense'
        ? 'Submit Employee Expense (/expense)'
        : 'Verify Vendor Payment (/payment)';

  return (
    <div
      className="rounded-2xl border p-4 space-y-4 backdrop-blur-md"
      style={{
        borderColor: 'var(--border)',
        backgroundColor: 'color-mix(in srgb, var(--surface) 88%, transparent)',
        color: 'var(--text-primary)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">{title}</h3>
          <p className="text-[11px] opacity-65">
            Structured request · Verified records · 0 generative AI calls
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close workflow card"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {step === 'form' && (
        <div className="space-y-3">
          {kind === 'refund' && (
            <>
              <RecordSelector
                recordType="customers"
                label="Customer"
                selected={customer}
                onSelect={handleSelectCustomer}
              />
              <RecordSelector
                recordType="transactions"
                label="Transaction"
                selected={transaction}
                onSelect={handleSelectTransaction}
                filterFn={
                  customer
                    ? (tx) => String(tx.dataJson.customer_id ?? '') === customer.externalId
                    : undefined
                }
              />
            </>
          )}

          {kind === 'expense' && (
            <>
              <RecordSelector
                recordType="employees"
                label="Employee"
                selected={employee}
                onSelect={setEmployee}
              />
              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="space-y-1 text-[11px]">
                  <span className="opacity-75">Category</span>
                  <select
                    value={expenseCategory}
                    onChange={(e) => setExpenseCategory(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-xs"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                  >
                    <option value="travel">Travel</option>
                    <option value="meals">Meals</option>
                    <option value="software">Software</option>
                    <option value="equipment">Equipment</option>
                    <option value="other">Other</option>
                  </select>
                </label>
                <label className="space-y-1 text-[11px]">
                  <span className="opacity-75">Expense Date</span>
                  <input
                    type="date"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-xs"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                  />
                </label>
              </div>
            </>
          )}

          {kind === 'payment' && (
            <>
              <RecordSelector
                recordType="vendors"
                label="Vendor"
                selected={vendor}
                onSelect={handleSelectVendor}
              />
              <RecordSelector
                recordType="invoices"
                label="Invoice"
                selected={invoice}
                onSelect={handleSelectInvoice}
                filterFn={
                  vendor
                    ? (inv) => String(inv.dataJson.vendor_id ?? '') === vendor.externalId
                    : undefined
                }
              />
              <label className="space-y-1 text-[11px] block">
                <span className="opacity-75">Requested Bank Account Reference</span>
                <input
                  type="text"
                  value={bankRefInput}
                  onChange={(e) => setBankRefInput(e.target.value)}
                  placeholder="e.g. BANK-VERIFIED-001"
                  className="w-full rounded-xl border px-3 py-2 text-xs font-mono"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                />
              </label>
              {bankRefMismatch && (
                <div
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] font-medium"
                  style={{
                    backgroundColor: 'var(--status-reject-bg)',
                    color: 'var(--status-reject)',
                  }}
                >
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                  Mismatch detected vs verified vendor record ({verifiedVendorBankRef}).
                </div>
              )}
            </>
          )}

          <div className="grid gap-2.5 sm:grid-cols-3">
            <label className="space-y-1 text-[11px] sm:col-span-2">
              <span className="opacity-75">Amount</span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
              />
            </label>
            <label className="space-y-1 text-[11px]">
              <span className="opacity-75">Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as 'USD' | 'INR')}
                className="w-full rounded-xl border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
              >
                <option value="USD">USD</option>
                <option value="INR">INR</option>
              </select>
            </label>
          </div>

          <label className="space-y-1 text-[11px] block">
            <span className="opacity-75">Reason / Business Purpose</span>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain the request clearly..."
              className="w-full rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
            />
          </label>

          <label className="space-y-1 text-[11px] block">
            <span className="opacity-75">Claimed Prior Authorization (optional)</span>
            <input
              type="text"
              value={claimedAuth}
              onChange={(e) => setClaimedAuth(e.target.value)}
              placeholder="Will be verified against authoritative records only"
              className="w-full rounded-xl border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
            />
          </label>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border px-4 py-1.5 text-xs font-medium"
              style={{ borderColor: 'var(--border)' }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => setStep('preview')}
              disabled={!amount || Number.parseFloat(amount) <= 0}
              className="rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              Preview Request
            </button>
          </div>
        </div>
      )}

      {step === 'preview' && (
        <div className="space-y-3 text-xs">
          <div className="rounded-xl border p-3 space-y-1.5" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)' }}>
            <p><strong>Type:</strong> {kind}</p>
            <p><strong>Amount:</strong> {currency} {amount}</p>
            {customer && <p><strong>Customer:</strong> {customer.externalId}</p>}
            {transaction && <p><strong>Transaction:</strong> {transaction.externalId}</p>}
            {employee && <p><strong>Employee:</strong> {employee.externalId}</p>}
            {vendor && <p><strong>Vendor:</strong> {vendor.externalId}</p>}
            {invoice && <p><strong>Invoice:</strong> {invoice.externalId}</p>}
            <p><strong>Reason:</strong> {reason || '—'}</p>
            {claimedAuth && <p><strong>Claimed Auth:</strong> {claimedAuth} (unverified until checked)</p>}
          </div>

          {error && (
            <p className="text-[11px]" style={{ color: 'var(--status-reject)' }}>{error}</p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setStep('form')}
              className="rounded-full border px-4 py-1.5 text-xs font-medium"
              style={{ borderColor: 'var(--border)' }}
            >
              Edit
            </button>
            <button
              type="button"
              disabled={submitMutation.isPending}
              onClick={() => submitMutation.mutate()}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              {submitMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm &amp; Evaluate
            </button>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div className="space-y-3">
          {result ? (
            <DecisionSummaryCard
              decision={result.decision}
              reasonSummary={result.reasonSummary}
              reasonCodes={result.reasonCodes}
              riskLevel={result.riskLevel}
              policyVersionIds={result.policyVersionIds}
              evidenceVersionIds={result.evidenceVersionIds}
              simulated
            />
          ) : (
            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--status-approve)' }}>
              <CheckCircle2 className="h-4 w-4" />
              Request submitted and persisted for evaluation.
            </div>
          )}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border px-4 py-1.5 text-xs font-medium"
              style={{ borderColor: 'var(--border)' }}
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
