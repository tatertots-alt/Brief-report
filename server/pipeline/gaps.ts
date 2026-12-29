/**
 * Step 6: Check against the 8 required decisions and add missing ones.
 *
 * What goes in: ClassifiedItem list and the original request text.
 * What comes out: ClassifiedItem list with every uncovered required decision added as MISSING.
 * Why it exists: Makes sure key decisions are never overlooked before work starts.
 */

import type { ClassifiedItem, GapDefinition, GapKey } from '../../shared/types.ts';

export const REQUIRED_CHECKLIST: GapDefinition[] = [
  {
    key: 'pages',
    label: 'Pages or screens',
    category: 'deliverable',
    question: 'Which exact pages or screens must be included in launch scope?',
    impactOnScope: 4,
    reason: 'No explicit list of pages or screens was found.',
  },
  {
    key: 'features',
    label: 'Features',
    category: 'feature',
    question: 'What exact must-have features are needed for version one?',
    impactOnScope: 5,
    reason: 'No clear list of required features was found.',
  },
  {
    key: 'content',
    label: 'Content',
    category: 'responsibility',
    question: 'Who will provide the final text, photos, and logo files, and when?',
    impactOnScope: 4,
    reason: 'It is not confirmed who provides all final content and media.',
  },
  {
    key: 'deadline',
    label: 'Deadline',
    category: 'date',
    question: 'What is the single firm launch date, and is it fixed or flexible?',
    impactOnScope: 5,
    reason: 'No firm calendar deadline is confirmed.',
  },
  {
    key: 'definitionOfDone',
    label: 'Definition of done',
    category: 'constraint',
    question: 'What must be true for you to consider the project finished and approved?',
    impactOnScope: 4,
    reason: 'No completion or sign-off criteria were mentioned.',
  },
  {
    key: 'responsibilities',
    label: 'Responsibilities',
    category: 'responsibility',
    question: 'Who is responsible for providing assets, reviewing drafts, and final sign-off?',
    impactOnScope: 4,
    reason: 'Project roles and approval owner are not clearly assigned.',
  },
  {
    key: 'budget',
    label: 'Budget',
    category: 'constraint',
    question: 'What is the confirmed budget range for this project?',
    impactOnScope: 5,
    reason: 'No confirmed budget range was given.',
  },
  {
    key: 'hosting',
    label: 'Hosting',
    category: 'constraint',
    question: 'Where should the finished site or app be hosted, and who owns the hosting account?',
    impactOnScope: 3,
    reason: 'No hosting platform or account owner was mentioned.',
  },
];

function isGapCovered(key: GapKey, items: ClassifiedItem[], originalText: string): boolean {
  const verifiedItems = items.filter((i) => i.quoteVerified && !i.isExclusion);
  const textOfItems = verifiedItems
    .map((i) => `${i.statement} ${i.quote ?? ''}`.toLowerCase())
    .join(' ');
  const combined = `${textOfItems} ${originalText.toLowerCase()}`;

  switch (key) {
    case 'pages':
      return verifiedItems.some(
        (i) =>
          i.category === 'deliverable' &&
          /\b(page|pages|homepage|home|menu|about|contact|pricing|faq|screens?|landing page)\b/i.test(
            `${i.statement} ${i.quote ?? ''}`
          )
      );
    case 'features':
      return verifiedItems.some((i) => i.category === 'feature');
    case 'content':
      return verifiedItems.some(
        (i) =>
          /\b(photo|photos|copy|text|image|images|content|assets|logo|send over|provide|supply)\b/i.test(
            `${i.statement} ${i.quote ?? ''}`
          )
      );
    case 'deadline':
      return verifiedItems.some((i) => i.category === 'date');
    case 'definitionOfDone':
      return /\b(definition of done|acceptance criteria|complete when|done when|ready for handover|sign[- ]off criteria)\b/i.test(
        combined
      );
    case 'responsibilities':
      return verifiedItems.some((i) => i.category === 'responsibility');
    case 'budget':
      return /(?:₹|Rs\.?\s?|INR\s?|\$\s?|£\s?|€\s?)[\d,]+|\bbudget\b/i.test(textOfItems);
    case 'hosting':
      return /\b(host|hosting|hosted|hostinger|bluehost|godaddy|siteground|vercel|netlify|aws|render|heroku|railway|fly\.io|firebase|github pages|webflow|shopify|wordpress|squarespace|cloudflare|digitalocean)\b/i.test(
        combined
      );
    default:
      return false;
  }
}

export function detectGaps(
  classifiedItems: ClassifiedItem[],
  originalText: string
): { items: ClassifiedItem[]; addedCount: number } {
  const gapItems: ClassifiedItem[] = [];

  for (const def of REQUIRED_CHECKLIST) {
    if (!isGapCovered(def.key, classifiedItems, originalText)) {
      gapItems.push({
        id: `gap-${def.key}`,
        category: def.category,
        statement: `Missing: ${def.label}`,
        quote: null,
        quoteVerified: false,
        quoteDroppedReason: def.reason,
        start: null,
        end: null,
        isExclusion: false,
        contradictionNote: null,
        followUpQuestion: def.question,
        impactOnScope: def.impactOnScope,
        status: 'Missing',
        statusReason: def.reason,
        relatedVagueFlags: [],
        uncertainty: 5,
        gapKey: def.key,
        suggestedQuestion: def.question,
      });
    }
  }

  return {
    items: [...classifiedItems, ...gapItems],
    addedCount: gapItems.length,
  };
}
