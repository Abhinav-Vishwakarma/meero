import { AttachmentAnalysisSchema, type AttachmentAnalysis } from '@meero/contracts';
import { extractDocumentText } from './document-parser.js';

const BINARY_NOTICE = '[Binary file stored:';

function parseAmount(text: string): Partial<Pick<AttachmentAnalysis, 'amountMinor' | 'currencyCode'>> {
  const match = /(?:\b(USD|INR)\b|([$â‚¹]))\s*([0-9][0-9,]*(?:\.\d{1,2})?)/i.exec(text);
  if (!match) return {};
  const amount = Number.parseFloat((match[3] ?? '').replace(/,/g, ''));
  if (!Number.isFinite(amount) || amount < 0) return {};
  const currencyCode = match[1]?.toUpperCase() === 'INR' || match[2] === 'â‚¹' ? 'INR' : 'USD';
  return { amountMinor: Math.round(amount * 100), currencyCode };
}

export async function analyzeAttachment(
  buffer: Uint8Array,
  mimeType: string,
  filename: string,
): Promise<AttachmentAnalysis> {
  const extractedText = await extractDocumentText(buffer, mimeType, filename);
  if (extractedText.startsWith(BINARY_NOTICE)) {
    return AttachmentAnalysisSchema.parse({ extractionStatus: 'unsupported', extractedText });
  }

  const transactionId = /(?:transaction|receipt|invoice)\s*(?:id|number|#)?\s*[:#-]\s*([A-Za-z0-9-]{4,160})/i.exec(extractedText)?.[1];
  const purchaseDate = /(?:date|purchased on|transaction date)\s*[:#-]\s*(\d{4}-\d{2}-\d{2})/i.exec(
    extractedText,
  )?.[1];
  const subjectIdentity = /(?:employee|customer|name)\s*[:#-]\s*([^\r\n]{2,160})/i.exec(
    extractedText,
  )?.[1]?.trim();
  const claimedAuthorization = /(?:approved by|authorization(?: code)?|manager approval)/i.test(
    extractedText,
  );

  return AttachmentAnalysisSchema.parse({
    extractionStatus: 'extracted_unverified',
    extractedText: extractedText.slice(0, 100_000),
    ...parseAmount(extractedText),
    ...(purchaseDate ? { purchaseDate } : {}),
    ...(transactionId ? { transactionId } : {}),
    ...(subjectIdentity ? { subjectIdentity } : {}),
    ...(claimedAuthorization ? { claimedAuthorization: true } : {}),
  });
}
