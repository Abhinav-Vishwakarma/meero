import { and, companyRecords, eq, isNull, type MeeroDatabase } from '@meero/database';
import type { EvidenceRecordInput } from '@meero/contracts';

type RecordData = Record<string, unknown>;

export interface ResolvedRefundRecords {
  customerId?: string;
  transactionId?: string;
  transactionDate?: string;
  recordedAmountMinor?: number;
  currencyCode?: string;
  evidence: EvidenceRecordInput[];
  missingFields: string[];
}

function stringField(data: RecordData, field: string): string | undefined {
  const value = data[field];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function integerField(data: RecordData, field: string): number | undefined {
  const value = data[field];
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : NaN;
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : undefined;
}

function extractIdentifier(message: string, prefix: 'CUST' | 'TXN'): string | undefined {
  const match = new RegExp(`\\b${prefix}-[A-Z0-9-]+\\b`, 'i').exec(message);
  return match?.[0]?.toUpperCase();
}

/** Resolves exact identifiers from the tenant's verified PostgreSQL records, never from RAG. */
export async function resolveRefundRecords(
  db: MeeroDatabase,
  organizationId: string,
  message: string,
): Promise<ResolvedRefundRecords> {
  const requestedCustomerId = extractIdentifier(message, 'CUST');
  const requestedTransactionId = extractIdentifier(message, 'TXN');
  const missingFields: string[] = [];

  if (!requestedTransactionId) {
    return { evidence: [], missingFields: ['transaction_id'] };
  }

  const [transaction] = await db
    .select()
    .from(companyRecords)
    .where(
      and(
        eq(companyRecords.organizationId, organizationId),
        eq(companyRecords.recordType, 'transactions'),
        eq(companyRecords.externalId, requestedTransactionId),
        eq(companyRecords.verificationStatus, 'verified'),
        isNull(companyRecords.archivedAt),
      ),
    )
    .limit(1);

  if (!transaction) {
    return { transactionId: requestedTransactionId, evidence: [], missingFields: ['verified_transaction'] };
  }

  const transactionData = transaction.dataJson;
  const customerId = stringField(transactionData, 'customer_id');
  const purchaseDate = stringField(transactionData, 'purchase_date');
  const amountMinor = integerField(transactionData, 'amount_minor');
  const currencyCode = stringField(transactionData, 'currency_code');
  const paymentStatus = stringField(transactionData, 'payment_status');

  if (!customerId || !purchaseDate || amountMinor === undefined || !currencyCode || paymentStatus !== 'captured') {
    return {
      ...(customerId ? { customerId } : {}),
      transactionId: transaction.externalId,
      evidence: [],
      missingFields: ['complete_verified_transaction'],
    };
  }

  if (requestedCustomerId && requestedCustomerId !== customerId) {
    return {
      customerId,
      transactionId: transaction.externalId,
      evidence: [],
      missingFields: ['transaction_customer_match'],
    };
  }

  const [customer] = await db
    .select({ id: companyRecords.id })
    .from(companyRecords)
    .where(
      and(
        eq(companyRecords.organizationId, organizationId),
        eq(companyRecords.recordType, 'customers'),
        eq(companyRecords.externalId, customerId),
        eq(companyRecords.verificationStatus, 'verified'),
        isNull(companyRecords.archivedAt),
      ),
    )
    .limit(1);
  if (!customer) missingFields.push('verified_customer');

  const normalizedDate = /^\d{4}-\d{2}-\d{2}$/.test(purchaseDate)
    ? `${purchaseDate}T00:00:00.000Z`
    : undefined;
  if (!normalizedDate) missingFields.push('purchase_date');

  return {
    customerId,
    transactionId: transaction.externalId,
    ...(normalizedDate ? { transactionDate: normalizedDate } : {}),
    recordedAmountMinor: amountMinor,
    currencyCode,
    evidence:
      missingFields.length === 0
        ? [
            {
              versionId: transaction.id,
              sourceType: 'system_ledger',
              scanStatus: 'verified',
              label: `Verified transaction ${transaction.externalId}`,
              facts: { amountMinor, currencyCode, receiptPresent: true },
            },
          ]
        : [],
    missingFields,
  };
}
