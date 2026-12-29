/**
 * Step 4: Verify every extracted quote against the original text.
 *
 * What goes in: Raw extracted items and the unchanged original request text.
 * What comes out: VerifiedItem objects where invented/paraphrased quotes are dropped.
 * Why it exists: Stops the AI from inventing details by checking every quote exists verbatim.
 */

import type { RawExtractedItem, VerifiedItem } from '../../shared/types.ts';

function findExactQuotePosition(
  originalText: string,
  quote: string
): { start: number; end: number; exactText: string } | null {
  const trimmed = quote.trim();
  if (!trimmed) {
    return null;
  }

  // Exact match first
  const exactIndex = originalText.indexOf(trimmed);
  if (exactIndex !== -1) {
    return {
      start: exactIndex,
      end: exactIndex + trimmed.length,
      exactText: originalText.slice(exactIndex, exactIndex + trimmed.length),
    };
  }

  // Case-insensitive match preserving exact source characters
  const lowerOriginal = originalText.toLowerCase();
  const lowerQuote = trimmed.toLowerCase();
  const ciIndex = lowerOriginal.indexOf(lowerQuote);
  if (ciIndex !== -1) {
    return {
      start: ciIndex,
      end: ciIndex + trimmed.length,
      exactText: originalText.slice(ciIndex, ciIndex + trimmed.length),
    };
  }

  return null;
}

export function verifyQuotes(
  rawItems: RawExtractedItem[],
  originalText: string
): VerifiedItem[] {
  return rawItems.map((item, index) => {
    const id = `item-${index + 1}`;
    const candidateQuote = item.quote ?? '';
    const match = findExactQuotePosition(originalText, candidateQuote);

    if (!match) {
      return {
        id,
        category: item.category,
        statement: item.statement,
        quote: null,
        quoteVerified: false,
        quoteDroppedReason:
          candidateQuote.trim().length === 0
            ? 'No quote was provided, so this point cannot be confirmed and is marked MISSING.'
            : 'The quote did not appear verbatim in the original text, so it was dropped and marked MISSING.',
        start: null,
        end: null,
        isExclusion: Boolean(item.isExclusion),
        contradictionNote: item.contradictionNote ?? null,
        followUpQuestion: item.followUpQuestion ?? null,
        impactOnScope: Math.min(5, Math.max(1, item.impactOnScope ?? 3)),
      };
    }

    return {
      id,
      category: item.category,
      statement: item.statement,
      quote: match.exactText,
      quoteVerified: true,
      quoteDroppedReason: null,
      start: match.start,
      end: match.end,
      isExclusion: Boolean(item.isExclusion),
      contradictionNote: item.contradictionNote ?? null,
      followUpQuestion: item.followUpQuestion ?? null,
      impactOnScope: Math.min(5, Math.max(1, item.impactOnScope ?? 3)),
    };
  });
}
