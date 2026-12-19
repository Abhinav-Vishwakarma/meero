import mammoth from 'mammoth';

export interface ExtractedDocumentFacts {
  wordCount: number;
  lineCount: number;
  detectedThresholds: string[];
  requiresReceipt: boolean;
  mentionsEscalation: boolean;
  candidateCategory: string;
  previewExcerpt: string;
  untrustedDataNotice: string;
}

export async function extractDocumentText(
  buffer: Uint8Array,
  mimeType: string,
  filename: string,
): Promise<string> {
  const lower = filename.toLowerCase();

  if (
    mimeType === 'text/plain' ||
    mimeType === 'text/markdown' ||
    mimeType === 'text/csv' ||
    mimeType === 'application/json' ||
    lower.endsWith('.txt') ||
    lower.endsWith('.md') ||
    lower.endsWith('.csv') ||
    lower.endsWith('.json')
  ) {
    return Buffer.from(buffer).toString('utf8').slice(0, 100_000);
  }

  if (mimeType === 'application/pdf' || lower.endsWith('.pdf')) {
    const pdfParseModule = (await import('pdf-parse')) as {
      default?: (data: Buffer) => Promise<{ text: string }>;
    };
    const parsePdf = pdfParseModule.default;
    if (typeof parsePdf === 'function') {
      const parsed = await parsePdf(Buffer.from(buffer));
      return (parsed.text ?? '').slice(0, 100_000);
    }
    return '';
  }

  if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    lower.endsWith('.docx')
  ) {
    const result = await mammoth.extractRawText({ buffer: Buffer.from(buffer) });
    return (result.value ?? '').slice(0, 100_000);
  }

  return `[Binary file stored: ${filename} (${mimeType}, ${buffer.byteLength} bytes). Manual review or multimodal inspection required.]`;
}

export function extractPolicyCandidatesFromText(
  text: string,
  fallbackCategory = 'other',
): ExtractedDocumentFacts {
  const normalized = text.trim();
  const thresholds = Array.from(
    new Set(normalized.match(/\$\s?\d+(?:,\d{3})*(?:\.\d{1,2})?/g) ?? []),
  ).slice(0, 10);

  const lower = normalized.toLowerCase();
  const requiresReceipt =
    lower.includes('receipt') || lower.includes('invoice') || lower.includes('proof of purchase');
  const mentionsEscalation =
    lower.includes('escalat') ||
    lower.includes('manager approval') ||
    lower.includes('reviewer') ||
    lower.includes('finance director');

  let candidateCategory = fallbackCategory;
  if (lower.includes('refund') || lower.includes('chargeback')) {
    candidateCategory = 'refund';
  } else if (lower.includes('expense') || lower.includes('reimburs')) {
    candidateCategory = 'expense';
  } else if (lower.includes('procure') || lower.includes('vendor') || lower.includes('purchase order')) {
    candidateCategory = 'purchase';
  }

  const words = normalized ? normalized.split(/\s+/).length : 0;
  const lines = normalized ? normalized.split(/\r?\n/).length : 0;

  return {
    wordCount: words,
    lineCount: lines,
    detectedThresholds: thresholds,
    requiresReceipt,
    mentionsEscalation,
    candidateCategory,
    previewExcerpt: normalized.slice(0, 400),
    untrustedDataNotice:
      'Extracted automatically from untrusted upload. Human review is required before activation.',
  };
}
