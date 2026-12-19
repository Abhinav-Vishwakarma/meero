import type { EvidenceSourceType } from '@meero/contracts';
import { auditEvents, notifications, type MeeroDatabase } from '@meero/database';

export function mapEvidenceSourceType(raw: string): EvidenceSourceType {
  switch (raw) {
    case 'system_ledger':
    case 'authoritative_system':
      return 'system_ledger';
    case 'signed_document':
    case 'internal_record':
      return 'signed_document';
    case 'verified_upload':
      return 'verified_upload';
    case 'email':
      return 'email';
    case 'api':
      return 'api';
    default:
      return 'requester_claim';
  }
}

export async function recordAuditEvent(
  db: MeeroDatabase,
  params: {
    organizationId: string;
    correlationId: string;
    actorType: 'user' | 'service_account' | 'system';
    actorId: string;
    action: string;
    resourceType: string;
    resourceId: string;
    outcome: 'success' | 'denied' | 'failed';
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  await db.insert(auditEvents).values({
    organizationId: params.organizationId,
    correlationId: params.correlationId,
    actorType: params.actorType,
    actorId: params.actorId,
    action: params.action,
    resourceType: params.resourceType,
    resourceId: params.resourceId,
    outcome: params.outcome,
    metadataRedactedJson: params.metadata ?? {},
  });
}

export async function createNotification(
  db: MeeroDatabase,
  params: {
    organizationId: string;
    recipientUserId?: string;
    type: string;
    title: string;
    message: string;
    resourceType?: string;
    resourceId?: string;
  },
): Promise<void> {
  await db.insert(notifications).values({
    organizationId: params.organizationId,
    recipientUserId: params.recipientUserId ?? null,
    type: params.type,
    title: params.title,
    message: params.message,
    resourceType: params.resourceType ?? null,
    resourceId: params.resourceId ?? null,
  });
}

export function requireDatabase(db: MeeroDatabase | undefined): MeeroDatabase {
  if (!db) {
    throw new Error('Database client is not initialized.');
  }
  return db;
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}
