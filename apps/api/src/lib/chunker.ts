import { createHash } from 'node:crypto';

export interface TextChunk {
  chunkIndex: number;
  content: string;
  sectionHeading: string | null;
  pageNumber: number | null;
  contentHash: string;
}

export interface ChunkOptions {
  maxChars?: number;
  overlapChars?: number;
}

/**
 * Pure deterministic document chunker that preserves Markdown section headings
 * and PDF form-feed (\f) page references for grounded citations.
 */
export function chunkDocumentText(rawText: string, options: ChunkOptions = {}): TextChunk[] {
  const maxChars = options.maxChars ?? 750;
  const overlapChars = options.overlapChars ?? 100;
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const pages = normalized.split('\f');
  const hasMultiplePages = pages.length > 1;
  const chunks: TextChunk[] = [];
  let currentHeading: string | null = null;

  for (let pIdx = 0; pIdx < pages.length; pIdx++) {
    const pageText = (pages[pIdx] ?? '').trim();
    if (!pageText) continue;
    const pageNumber = hasMultiplePages ? pIdx + 1 : null;

    const lines = pageText.split('\n');
    let buffer = '';

    const flush = () => {
      const cleaned = buffer.trim();
      if (!cleaned) return;
      chunks.push({
        chunkIndex: chunks.length,
        content: cleaned,
        sectionHeading: currentHeading,
        pageNumber,
        contentHash: createHash('sha256').update(cleaned).digest('hex'),
      });
    };

    for (const line of lines) {
      const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line.trim());
      if (headingMatch) {
        if (buffer.trim().length > 0) {
          flush();
          buffer = '';
        }
        currentHeading = (headingMatch[2] ?? '').trim().slice(0, 180) || null;
        buffer = `${line}\n`;
        continue;
      }

      if (buffer.length + line.length + 1 > maxChars && buffer.trim().length > 0) {
        flush();
        const tail = overlapChars > 0 ? buffer.slice(Math.max(0, buffer.length - overlapChars)).trim() : '';
        buffer = tail ? `${tail}\n${line}\n` : `${line}\n`;
      } else {
        buffer += `${line}\n`;
      }
    }

    if (buffer.trim().length > 0) {
      flush();
    }
  }

  return chunks;
}
