import { createHash } from 'node:crypto';

/**
 * sha256 (hex) of a screening question's text, used to keep questions unique.
 * The text is trimmed, its whitespace collapsed and lowercased first, so
 * questions that differ only in spacing or case get the same hash.
 */
export function hashScreeningQuestion(question: string): string {
  const normalized = question.trim().replace(/\s+/g, ' ').toLowerCase();

  return createHash('sha256').update(normalized).digest('hex');
}
