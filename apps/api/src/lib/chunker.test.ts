import { describe, expect, it } from 'vitest';
import { chunkDocumentText } from './chunker.js';

describe('chunkDocumentText', () => {
  it('preserves markdown headings and deterministic hashes', () => {
    const text = `# Expense Policy\nAuto-approve up to $500 with receipt.\n\n## Escalations\nAbove $500 escalates to Finance Manager.`;
    const chunks = chunkDocumentText(text, { maxChars: 60, overlapChars: 10 });
    expect(chunks.length).toBeGreaterThanOrEqual(2);
    expect(chunks[0]?.sectionHeading).toBe('Expense Policy');
    expect(chunks.some((c) => c.sectionHeading === 'Escalations')).toBe(true);
    expect(chunks[0]?.contentHash).toMatch(/^[a-f0-9]{64}$/);
  });

  it('tracks 1-indexed page numbers for form-feed separated PDF text', () => {
    const text = `Page one content about refunds.\fPage two content about exceptions.`;
    const chunks = chunkDocumentText(text);
    expect(chunks).toHaveLength(2);
    expect(chunks[0]?.pageNumber).toBe(1);
    expect(chunks[1]?.pageNumber).toBe(2);
  });
});
