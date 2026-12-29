/**
 * Step 1: Segment the request into sentences.
 *
 * What goes in: The raw pasted request string.
 * What comes out: An array of SentenceSpan objects with exact start and end character indexes.
 * Why it exists: Gives later steps exact character positions so highlights always map cleanly to the original text.
 */

import type { SentenceSpan } from '../../shared/types.ts';

function isAbbreviation(text: string, dotIndex: number): boolean {
  const before = text.slice(Math.max(0, dotIndex - 6), dotIndex + 1).toLowerCase();
  return /(?:e\.g\.|i\.e\.|etc\.|mr\.|mrs\.|ms\.|dr\.|vs\.|st\.)$/.test(before);
}

function isDecimalOrDomain(text: string, dotIndex: number): boolean {
  const prev = text[dotIndex - 1] ?? '';
  const next = text[dotIndex + 1] ?? '';
  return /\S/.test(prev) && /[a-z0-9]/i.test(next);
}

/**
 * Splits text on sentence-ending punctuation or blank/new lines while preserving
 * exact character offsets inside the original string.
 */
export function segmentText(text: string): SentenceSpan[] {
  const spans: SentenceSpan[] = [];
  if (!text || text.trim().length === 0) {
    return spans;
  }

  let chunkStart = 0;

  const pushSpan = (rawStart: number, rawEnd: number) => {
    let start = rawStart;
    let end = rawEnd;

    while (start < end && /\s/.test(text[start])) {
      start += 1;
    }
    while (end > start && /\s/.test(text[end - 1])) {
      end -= 1;
    }

    if (end > start) {
      spans.push({
        index: spans.length,
        text: text.slice(start, end),
        start,
        end,
      });
    }
  };

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (ch === '\n') {
      pushSpan(chunkStart, i);
      chunkStart = i + 1;
      continue;
    }

    if (ch === '.' || ch === '!' || ch === '?') {
      if (ch === '.' && (isAbbreviation(text, i) || isDecimalOrDomain(text, i))) {
        continue;
      }

      const next = text[i + 1];
      if (next === undefined || /\s/.test(next) || next === '"' || next === ')' || next === "'") {
        let end = i + 1;
        while (end < text.length && (text[end] === '.' || text[end] === '!' || text[end] === '?' || text[end] === '"' || text[end] === ')')) {
          end += 1;
        }
        pushSpan(chunkStart, end);
        chunkStart = end;
        i = end - 1;
      }
    }
  }

  if (chunkStart < text.length) {
    pushSpan(chunkStart, text.length);
  }

  return spans;
}
