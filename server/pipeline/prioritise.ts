/**
 * Step 7: Prioritise up to 5 client questions.
 *
 * What goes in: ClassifiedItem list (including Missing gaps) and standalone VagueFlag list.
 * What comes out: Up to 5 ClientQuestion objects sorted by (impactOnScope * uncertainty).
 * Why it exists: Keeps follow-up emails short and focused on the highest-impact unknowns.
 */

import {
  MAX_CLIENT_QUESTIONS,
  type ClassifiedItem,
  type ClientQuestion,
  type VagueFlag,
} from '../../shared/types.ts';

function impactLabel(impact: number): string {
  if (impact >= 5) return 'Critical scope impact';
  if (impact === 4) return 'High scope impact';
  if (impact === 3) return 'Moderate scope impact';
  return 'Low scope impact';
}

function uncertaintyLabel(uncertainty: number): string {
  if (uncertainty >= 5) return 'completely unconfirmed';
  if (uncertainty === 4) return 'highly uncertain';
  if (uncertainty === 3) return 'moderately vague';
  return 'mostly clear';
}

function normalizeQuestionKey(question: string): string {
  return question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .slice(0, 6)
    .join(' ');
}

export function prioritiseQuestions(
  items: ClassifiedItem[],
  vagueFlags: VagueFlag[]
): ClientQuestion[] {
  const candidates: ClientQuestion[] = [];

  for (const item of items) {
    if (item.status === 'Confirmed') continue;
    const question = item.suggestedQuestion?.trim();
    if (!question) continue;

    const impactOnScope = Math.min(5, Math.max(1, item.impactOnScope));
    const uncertainty = Math.min(5, Math.max(1, item.uncertainty));
    const score = impactOnScope * uncertainty;

    const statusTag =
      item.status === 'Missing'
        ? 'not covered in the request'
        : item.contradictionNote
        ? 'conflicting details found'
        : 'wording is unclear';

    const rankingReason = `${impactLabel(impactOnScope)} (${impactOnScope}/5) × ${uncertaintyLabel(uncertainty)} (${uncertainty}/5) — ${statusTag}.`;

    candidates.push({
      id: `q-${item.id}`,
      question,
      category: item.category,
      sourceStatus: item.status,
      impactOnScope,
      uncertainty,
      score,
      rankingReason,
      relatedItemId: item.id,
      relatedQuote: item.quote,
    });
  }

  const coveredFlagIds = new Set<string>();
  for (const item of items) {
    for (const flag of item.relatedVagueFlags) {
      coveredFlagIds.add(flag.id);
    }
  }

  for (const flag of vagueFlags) {
    if (coveredFlagIds.has(flag.id)) continue;

    const score = flag.impactOnScope * flag.uncertainty;
    candidates.push({
      id: `q-${flag.id}`,
      question: flag.followUpQuestion,
      category: 'general',
      sourceStatus: 'Unclear',
      impactOnScope: flag.impactOnScope,
      uncertainty: flag.uncertainty,
      score,
      rankingReason: `${impactLabel(flag.impactOnScope)} (${flag.impactOnScope}/5) × ${uncertaintyLabel(flag.uncertainty)} (${flag.uncertainty}/5) — triggered by "${flag.matchedText}".`,
      relatedItemId: null,
      relatedQuote: flag.matchedText,
    });
  }

  // Prefer contradictions first among ties, then Missing, then Unclear.
  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const aConflict = a.rankingReason.includes('conflicting') ? 1 : 0;
    const bConflict = b.rankingReason.includes('conflicting') ? 1 : 0;
    if (bConflict !== aConflict) return bConflict - aConflict;
    if (a.sourceStatus !== b.sourceStatus) {
      return a.sourceStatus === 'Missing' ? -1 : 1;
    }
    return a.id.localeCompare(b.id);
  });

  const unique: ClientQuestion[] = [];
  const seenKeys = new Set<string>();

  for (const q of candidates) {
    const key = normalizeQuestionKey(q.question);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    unique.push(q);
    if (unique.length >= MAX_CLIENT_QUESTIONS) break;
  }

  return unique;
}
