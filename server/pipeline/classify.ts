/**
 * Step 5: Classify each verified item as Confirmed, Unclear, or Missing.
 *
 * What goes in: VerifiedItem list and rule-based VagueFlag list.
 * What comes out: ClassifiedItem list with status, plain-English reason, and uncertainty score.
 * Why it exists: Enforces the core BriefReady rule — Confirmed only when verified AND specific.
 */

import type { ClassifiedItem, VagueFlag, VerifiedItem } from '../../shared/types.ts';

const HEDGING_PATTERN = /\b(maybe|probably|roughly|approximately|either|or so|not sure|unsure|tbd|tbc|might|possibly|ideally|sometime|eventually)\b/i;

function getOverlappingFlags(item: VerifiedItem, vagueFlags: VagueFlag[]): VagueFlag[] {
  if (!item.quoteVerified || item.start === null || item.end === null) {
    return [];
  }

  return vagueFlags.filter(
    (flag) => flag.start < item.end! && flag.end > item.start!
  );
}

function buildFallbackQuestion(item: VerifiedItem, overlappingFlags: VagueFlag[]): string {
  if (item.followUpQuestion) {
    return item.followUpQuestion;
  }
  if (overlappingFlags.length > 0) {
    return overlappingFlags[0].followUpQuestion;
  }
  if (item.contradictionNote) {
    return `Can you clarify this conflict: ${item.contradictionNote}`;
  }
  return `Can you confirm the exact details for "${item.statement}"?`;
}

/**
 * Applies deterministic classification rules:
 * - Missing: quote was not verified (nothing verbatim in the request).
 * - Unclear: quote was verified, but it overlaps vague terms, hedging words, or a contradiction.
 * - Confirmed: quote was verified and contains no vague/hedging/contradictory signals.
 */
export function classifyItems(
  verifiedItems: VerifiedItem[],
  vagueFlags: VagueFlag[]
): ClassifiedItem[] {
  return verifiedItems.map((item) => {
    // Rule 1: Unverified quotes can NEVER be Confirmed or Unclear.
    if (!item.quoteVerified || !item.quote || item.start === null || item.end === null) {
      return {
        ...item,
        status: 'Missing',
        statusReason:
          item.quoteDroppedReason ??
          'No matching text was found in the original request.',
        relatedVagueFlags: [],
        uncertainty: 5,
        gapKey: null,
        suggestedQuestion: buildFallbackQuestion(item, []),
      };
    }

    const overlappingFlags = getOverlappingFlags(item, vagueFlags);
    const hasContradiction = Boolean(item.contradictionNote && item.contradictionNote.trim().length > 0);
    const hasHedging = HEDGING_PATTERN.test(item.quote);

    // Rule 2: Contradictory quote -> Unclear.
    if (hasContradiction) {
      return {
        ...item,
        status: 'Unclear',
        statusReason: `Contradictory or conflicting detail: ${item.contradictionNote}`,
        relatedVagueFlags: overlappingFlags,
        uncertainty: 5,
        gapKey: null,
        suggestedQuestion: buildFallbackQuestion(item, overlappingFlags),
      };
    }

    // Rule 3: Overlaps rule-based vague terms -> Unclear.
    if (overlappingFlags.length > 0) {
      const words = overlappingFlags.map((f) => `"${f.matchedText}"`).join(', ');
      const maxUncertainty = Math.max(...overlappingFlags.map((f) => f.uncertainty));
      return {
        ...item,
        status: 'Unclear',
        statusReason: `Verified quote contains vague language (${words}) that needs specifics.`,
        relatedVagueFlags: overlappingFlags,
        uncertainty: maxUncertainty,
        gapKey: null,
        suggestedQuestion: buildFallbackQuestion(item, overlappingFlags),
      };
    }

    // Rule 4: Contains hedging language -> Unclear.
    if (hasHedging) {
      return {
        ...item,
        status: 'Unclear',
        statusReason: 'Verified quote uses tentative wording that is not yet a firm commitment.',
        relatedVagueFlags: [],
        uncertainty: 4,
        gapKey: null,
        suggestedQuestion: buildFallbackQuestion(item, []),
      };
    }

    // Rule 5: Verified exact quote and specific -> Confirmed.
    return {
      ...item,
      status: 'Confirmed',
      statusReason: 'Quote exists verbatim in the request and is specific with no vague terms.',
      relatedVagueFlags: [],
      uncertainty: 1,
      gapKey: null,
      suggestedQuestion: null,
    };
  });
}
