/**
 * Step 2: Rule-based vagueness detector.
 *
 * What goes in: The raw pasted request string.
 * What comes out: A list of VagueFlag entries with exact character offsets, reasons, and follow-up questions.
 * Why it exists: Catches subjective or open-ended words deterministically without relying on AI guesswork.
 */

import type { VagueFlag } from '../../shared/types.ts';

interface VagueRule {
  word: string;
  pattern: RegExp;
  reason: string;
  followUpQuestion: string;
  impactOnScope: number;
  uncertainty: number;
}

const VAGUE_RULES: VagueRule[] = [
  {
    word: 'modern',
    pattern: /\bmodern\b/gi,
    reason: '"Modern" means different things to different people (layout, fonts, colors, or motion).',
    followUpQuestion: 'Which 2 or 3 example websites capture the modern look you have in mind?',
    impactOnScope: 3,
    uncertainty: 4,
  },
  {
    word: 'simple',
    pattern: /\bsimple\b/gi,
    reason: '"Simple" could mean fewer pages, minimal styling, or fewer user steps.',
    followUpQuestion: 'When you say "simple", do you mean minimal visual styling, fewer pages, or fewer features?',
    impactOnScope: 4,
    uncertainty: 4,
  },
  {
    word: 'clean',
    pattern: /\bclean\b/gi,
    reason: '"Clean" is subjective and does not specify spacing, typography, or brand palette.',
    followUpQuestion: 'Do you have brand colors, fonts, or reference sites that illustrate the clean style you want?',
    impactOnScope: 3,
    uncertainty: 3,
  },
  {
    word: 'minimal',
    pattern: /\bminimal(?:ist)?\b/gi,
    reason: '"Minimal" leaves open how much copy, imagery, or functionality stays on screen.',
    followUpQuestion: 'Which sections or elements must stay visible, and what should be left out?',
    impactOnScope: 3,
    uncertainty: 3,
  },
  {
    word: 'professional',
    pattern: /\bprofessional\b/gi,
    reason: '"Professional" is open to interpretation without industry references or tone guidelines.',
    followUpQuestion: 'What tone should the site feel like (corporate, boutique, friendly, technical)?',
    impactOnScope: 2,
    uncertainty: 3,
  },
  {
    word: 'quickly',
    pattern: /\bquickly\b/gi,
    reason: '"Quickly" gives no concrete launch date or milestone.',
    followUpQuestion: 'What exact target date do you need this live, and is that date fixed or flexible?',
    impactOnScope: 5,
    uncertainty: 5,
  },
  {
    word: 'asap',
    pattern: /\basap\b/gi,
    reason: '"ASAP" expresses urgency without a usable calendar deadline.',
    followUpQuestion: 'What specific date is the latest acceptable launch date, and what happens if we miss it?',
    impactOnScope: 5,
    uncertainty: 5,
  },
  {
    word: 'soon',
    pattern: /\bsoon\b/gi,
    reason: '"Soon" does not define a week, month, or launch window.',
    followUpQuestion: 'Which specific date or week are you aiming to launch?',
    impactOnScope: 5,
    uncertainty: 5,
  },
  {
    word: 'fast',
    pattern: /\bfast\b/gi,
    reason: '"Fast" could refer to project delivery speed or page-load performance.',
    followUpQuestion: 'Do you mean a fast delivery timeline or a specific page-speed target?',
    impactOnScope: 4,
    uncertainty: 4,
  },
  {
    word: 'eventually',
    pattern: /\beventually\b/gi,
    reason: '"Eventually" blurs whether an item is in phase one or out of scope for now.',
    followUpQuestion: 'Should this be included in the initial launch or saved for a later phase?',
    impactOnScope: 4,
    uncertainty: 4,
  },
  {
    word: 'some',
    pattern: /\bsome\b/gi,
    reason: '"Some" does not specify an exact count or list of items.',
    followUpQuestion: 'Can you list the exact items included instead of leaving the count open?',
    impactOnScope: 4,
    uncertainty: 4,
  },
  {
    word: 'several',
    pattern: /\bseveral\b/gi,
    reason: '"Several" leaves the quantity and scope open-ended.',
    followUpQuestion: 'How many exact items or pages should we plan for in this scope?',
    impactOnScope: 4,
    uncertainty: 4,
  },
  {
    word: 'a few',
    pattern: /\ba few\b/gi,
    reason: '"A few" does not define an exact number of deliverables or features.',
    followUpQuestion: 'What is the exact count and list of items you expect here?',
    impactOnScope: 3,
    uncertainty: 4,
  },
  {
    word: 'etc',
    pattern: /\betc\.?(?=$|[\s,;:!?)])/gi,
    reason: '"Etc." hides unspecified requirements that can expand scope unexpectedly.',
    followUpQuestion: 'What exact features or items were you grouping under "etc."?',
    impactOnScope: 5,
    uncertainty: 5,
  },
  {
    word: 'most of',
    pattern: /\bmost of\b/gi,
    reason: '"Most of" leaves unclear which remaining items are missing or delayed.',
    followUpQuestion: 'Which specific items will be ready by that date, and who supplies the rest?',
    impactOnScope: 3,
    uncertainty: 4,
  },
  {
    word: 'probably',
    pattern: /\bprobably\b/gi,
    reason: '"Probably" signals uncertainty rather than a firm commitment.',
    followUpQuestion: 'Can you confirm whether this is locked in or still tentative?',
    impactOnScope: 4,
    uncertainty: 4,
  },
  {
    word: 'maybe',
    pattern: /\bmaybe\b/gi,
    reason: '"Maybe" leaves scope, budget, or dates unconfirmed.',
    followUpQuestion: 'Is this confirmed or just a rough starting idea?',
    impactOnScope: 4,
    uncertainty: 4,
  },
  {
    word: 'around',
    pattern: /\baround\b/gi,
    reason: '"Around" gives an approximate value rather than a firm cap or target.',
    followUpQuestion: 'What is the firm upper limit or exact target figure here?',
    impactOnScope: 4,
    uncertainty: 4,
  },
  {
    word: 'or so',
    pattern: /\bor so\b/gi,
    reason: '"Or so" leaves the range imprecise for planning and sign-off.',
    followUpQuestion: 'What exact minimum and maximum range should we use?',
    impactOnScope: 4,
    uncertainty: 4,
  },
  {
    word: 'not too expensive',
    pattern: /\bnot too expensive\b/gi,
    reason: '"Not too expensive" gives no concrete budget figure.',
    followUpQuestion: 'What is your confirmed total budget range for this project?',
    impactOnScope: 5,
    uncertainty: 5,
  },
  {
    word: 'cheap',
    pattern: /\bcheap\b/gi,
    reason: '"Cheap" does not define a workable budget cap.',
    followUpQuestion: 'What is your firm budget ceiling for design and development?',
    impactOnScope: 5,
    uncertainty: 5,
  },
  {
    word: 'affordable',
    pattern: /\baffordable\b/gi,
    reason: '"Affordable" varies widely between teams and gives no budget limit.',
    followUpQuestion: 'What budget range feels right for this phase of work?',
    impactOnScope: 5,
    uncertainty: 5,
  },
  {
    word: 'easy to update',
    pattern: /\beasy (?:for us )?to update\b/gi,
    reason: '"Easy to update" does not specify which content needs editing or which tool/CMS to use.',
    followUpQuestion: 'Which exact fields do you need to edit yourself, and do you prefer a specific CMS?',
    impactOnScope: 4,
    uncertainty: 4,
  },
  {
    word: 'sometime',
    pattern: /\bsometime\b/gi,
    reason: '"Sometime" gives no fixed milestone or delivery date.',
    followUpQuestion: 'What exact calendar date should we target instead?',
    impactOnScope: 4,
    uncertainty: 4,
  },
  {
    word: 'ideally',
    pattern: /\bideally\b/gi,
    reason: '"Ideally" describes a preference, not a confirmed deadline or requirement.',
    followUpQuestion: 'Is this a hard requirement or a nice-to-have preference?',
    impactOnScope: 3,
    uncertainty: 4,
  },
  {
    word: 'user-friendly',
    pattern: /\buser[- ]friendly\b/gi,
    reason: '"User-friendly" has no measurable acceptance criteria.',
    followUpQuestion: 'What is the most important task a visitor must complete effortlessly?',
    impactOnScope: 3,
    uncertainty: 3,
  },
  {
    word: 'scalable',
    pattern: /\bscalable\b/gi,
    reason: '"Scalable" does not specify expected traffic, users, or future modules.',
    followUpQuestion: 'What traffic volume or future growth should we plan for in year one?',
    impactOnScope: 4,
    uncertainty: 4,
  },
  {
    word: 'nice',
    pattern: /\bnice\b/gi,
    reason: '"Nice" is subjective and cannot be tested or signed off.',
    followUpQuestion: 'What specific visual or functional qualities matter most to you?',
    impactOnScope: 2,
    uncertainty: 3,
  },
  {
    word: 'tbd',
    pattern: /\btbd\b/gi,
    reason: '"TBD" explicitly marks a detail as undecided.',
    followUpQuestion: 'When and by whom will this TBD item be decided?',
    impactOnScope: 4,
    uncertainty: 5,
  },
  {
    word: 'tbc',
    pattern: /\btbc\b/gi,
    reason: '"TBC" explicitly marks a detail as not yet confirmed.',
    followUpQuestion: 'When can you confirm this pending item?',
    impactOnScope: 4,
    uncertainty: 5,
  },
  {
    word: 'isn\'t huge',
    pattern: /\b(?:isn'?t|is not|not)\s+(?:huge|big|large)\b/gi,
    reason: 'Saying the budget is not huge does not give a usable amount or cap.',
    followUpQuestion: 'What is your confirmed total budget (or maximum limit) for this project?',
    impactOnScope: 5,
    uncertainty: 5,
  },
  {
    word: 'will see',
    pattern: /\bwill see\b/gi,
    reason: '"Will see" means this decision has not been made yet.',
    followUpQuestion: 'When will you decide this, and who will make the final call?',
    impactOnScope: 4,
    uncertainty: 4,
  },
];

/**
 * Finds all vague words and phrases in the request, keeping exact character
 * offsets sorted from start to end of the text.
 */
export function detectVagueness(text: string): VagueFlag[] {
  if (!text || text.trim().length === 0) {
    return [];
  }

  const rawMatches: VagueFlag[] = [];

  for (const rule of VAGUE_RULES) {
    const regex = new RegExp(rule.pattern.source, rule.pattern.flags);
    let match: RegExpExecArray | null = regex.exec(text);

    while (match !== null) {
      const matchedText = match[0];
      const start = match.index;
      const end = start + matchedText.length;

      rawMatches.push({
        id: `vague-${rule.word.replace(/\s+/g, '-')}-${start}`,
        word: rule.word,
        matchedText,
        start,
        end,
        reason: rule.reason,
        followUpQuestion: rule.followUpQuestion,
        impactOnScope: rule.impactOnScope,
        uncertainty: rule.uncertainty,
      });

      match = regex.exec(text);
    }
  }

  // Sort by start index, preferring longer matches when two rules overlap.
  rawMatches.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));

  // Deduplicate overlapping spans so each phrase is flagged once.
  const flags: VagueFlag[] = [];
  for (const candidate of rawMatches) {
    const overlapsExisting = flags.some(
      (existing) => candidate.start < existing.end && candidate.end > existing.start
    );
    if (!overlapsExisting) {
      flags.push(candidate);
    }
  }

  return flags;
}
