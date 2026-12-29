/**
 * Step 8: Compose the draft brief from CONFIRMED items only.
 *
 * What goes in: ClassifiedItem list and prioritised ClientQuestion list.
 * What comes out: An EditableBrief object and a deliverables checklist.
 * Why it exists: Ensures assumptions, unclear guesses, and exclusions never enter deliverables or features.
 */

import type {
  ClassifiedItem,
  ClientQuestion,
  DeliverableChecklistItem,
  EditableBrief,
} from '../../shared/types.ts';

export const TBC = 'To be confirmed';

function joinStatements(items: ClassifiedItem[]): string {
  if (items.length === 0) return TBC;
  return items.map((i) => `- ${i.statement}`).join('\n');
}

function pickMatchingConfirmed(
  confirmed: ClassifiedItem[],
  predicate: (item: ClassifiedItem) => boolean
): string {
  const matched = confirmed.filter(predicate);
  return joinStatements(matched);
}

export function composeBrief(
  items: ClassifiedItem[],
  questions: ClientQuestion[]
): { brief: EditableBrief; deliverablesChecklist: DeliverableChecklistItem[] } {
  const confirmed = items.filter((item) => item.status === 'Confirmed');

  const exclusions = confirmed.filter((item) => item.isExclusion);
  const deliverableItems = confirmed.filter(
    (item) => item.category === 'deliverable' && !item.isExclusion
  );
  const featureItems = confirmed.filter(
    (item) => item.category === 'feature' && !item.isExclusion
  );
  const constraintItems = confirmed.filter(
    (item) => item.category === 'constraint' && !item.isExclusion
  );
  const dateItems = confirmed.filter((item) => item.category === 'date');
  const responsibilityItems = confirmed.filter((item) => item.category === 'responsibility');

  const brief: EditableBrief = {
    projectGoal: pickMatchingConfirmed(
      confirmed.filter((i) => !i.isExclusion),
      (i) =>
        /\b(goal|objective|increase|grow|convert|achieve|target|redesign for|launch our new)\b/i.test(
          `${i.statement} ${i.quote ?? ''}`
        )
    ),
    deliverables: joinStatements(deliverableItems),
    pagesOrScreens: pickMatchingConfirmed(
      deliverableItems,
      (i) =>
        /\b(page|pages|homepage|home|screen|menu|about|contact|faq|pricing|landing page)\b/i.test(
          `${i.statement} ${i.quote ?? ''}`
        )
    ),
    keyFeatures: joinStatements(featureItems),
    constraints: joinStatements(
      constraintItems.filter(
        (i) =>
          !/\b(budget|₹|Rs\.?|INR|\$|£|€|host|hosting|hostinger|bluehost|godaddy|siteground|vercel|netlify|aws|railway|firebase|cloudflare|webflow|shopify|wordpress|squarespace|definition of done|acceptance criteria|done when|project goal)\b/i.test(
            `${i.statement} ${i.quote ?? ''}`
          )
      )
    ),
    exclusions: joinStatements(exclusions),
    content: pickMatchingConfirmed(
      confirmed.filter((i) => !i.isExclusion),
      (i) =>
        /\b(photo|photos|copy|text|image|images|content|assets|logo|send over|provide|supply)\b/i.test(
          `${i.statement} ${i.quote ?? ''}`
        )
    ),
    deadline: joinStatements(dateItems),
    budget: pickMatchingConfirmed(
      confirmed.filter((i) => !i.isExclusion),
      (i) => /\b(budget|inr|rs\.?)\b|₹|\$|£|€/i.test(`${i.statement} ${i.quote ?? ''}`)
    ),
    hosting: pickMatchingConfirmed(
      confirmed.filter((i) => !i.isExclusion),
      (i) =>
        /\b(host|hosting|hosted|hostinger|bluehost|godaddy|siteground|vercel|netlify|aws|render|railway|fly\.io|firebase|github pages|cloudflare|webflow|shopify|wordpress|squarespace|digitalocean)\b/i.test(
          `${i.statement} ${i.quote ?? ''}`
        )
    ),
    responsibilities: joinStatements(responsibilityItems),
    definitionOfDone: pickMatchingConfirmed(
      confirmed.filter((i) => !i.isExclusion),
      (i) =>
        /\b(definition of done|acceptance criteria|complete when|done when|ready for handover|sign[- ]off criteria)\b/i.test(
          `${i.statement} ${i.quote ?? ''}`
        )
    ),
    openNotes:
      questions.length > 0
        ? `There are ${questions.length} priority question${questions.length === 1 ? '' : 's'} waiting for client answers before confirming the remaining fields.`
        : 'Ready to start — all key details are confirmed.',
  };

  const deliverablesChecklist: DeliverableChecklistItem[] = deliverableItems.map((item, idx) => ({
    id: `check-${idx + 1}`,
    label: item.statement,
    checked: false,
    sourceQuote: item.quote,
  }));

  return { brief, deliverablesChecklist };
}
