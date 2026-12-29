/**
 * Formatting helpers for BriefReady exports and labels.
 *
 * What goes in: Edited brief, deliverables checklist, edited questions, or category keys.
 * What comes out: Plain labels and copy-ready text reflecting the user's latest edits.
 * Why it exists: Keeps Copy buttons accurate to whatever the user has edited on screen.
 */

import type {
  ClientQuestion,
  DeliverableChecklistItem,
  EditableBrief,
  ItemCategory,
} from '../../shared/types';

export const CATEGORY_LABELS: Record<ItemCategory, string> = {
  deliverable: 'Deliverables',
  feature: 'Features',
  constraint: 'Constraints',
  date: 'Dates',
  responsibility: 'Responsibilities',
};

export const CATEGORY_SINGULAR: Record<ItemCategory, string> = {
  deliverable: 'Deliverable',
  feature: 'Feature',
  constraint: 'Constraint',
  date: 'Date',
  responsibility: 'Responsibility',
};

export const BRIEF_FIELD_LABELS: Array<{
  key: keyof EditableBrief;
  label: string;
  placeholder: string;
  rows: number;
}> = [
  { key: 'projectGoal', label: 'Project goal', placeholder: 'To be confirmed', rows: 2 },
  { key: 'deliverables', label: 'Deliverables', placeholder: 'To be confirmed', rows: 3 },
  { key: 'pagesOrScreens', label: 'Pages or screens', placeholder: 'To be confirmed', rows: 2 },
  { key: 'keyFeatures', label: 'Key features', placeholder: 'To be confirmed', rows: 3 },
  { key: 'constraints', label: 'Constraints', placeholder: 'To be confirmed', rows: 3 },
  { key: 'exclusions', label: 'Exclusions (out of scope)', placeholder: 'To be confirmed', rows: 2 },
  { key: 'content', label: 'Content', placeholder: 'To be confirmed', rows: 2 },
  { key: 'deadline', label: 'Deadline', placeholder: 'To be confirmed', rows: 2 },
  { key: 'budget', label: 'Budget', placeholder: 'To be confirmed', rows: 2 },
  { key: 'hosting', label: 'Hosting', placeholder: 'To be confirmed', rows: 2 },
  { key: 'responsibilities', label: 'Responsibilities', placeholder: 'To be confirmed', rows: 2 },
  { key: 'definitionOfDone', label: 'Definition of done', placeholder: 'To be confirmed', rows: 2 },
  { key: 'openNotes', label: 'Open notes', placeholder: 'Any extra notes for kickoff', rows: 2 },
];

export function formatBriefForCopy(
  brief: EditableBrief,
  checklist: DeliverableChecklistItem[]
): string {
  const lines: string[] = ['PROJECT BRIEF (Draft from CONFIRMED points only)', ''];

  for (const field of BRIEF_FIELD_LABELS) {
    const value = brief[field.key]?.trim() || 'To be confirmed';
    lines.push(`${field.label}:`);
    lines.push(value);
    lines.push('');
  }

  lines.push('Deliverables Checklist:');
  if (checklist.length === 0) {
    lines.push('- [ ] To be confirmed');
  } else {
    for (const item of checklist) {
      lines.push(`- [${item.checked ? 'x' : ' '}] ${item.label}`);
    }
  }

  return lines.join('\n').trim();
}

export function formatQuestionsForCopy(questions: ClientQuestion[]): string {
  const valid = questions.filter((q) => q.question.trim().length > 0);
  if (valid.length === 0) {
    return 'No open client questions right now.';
  }

  const lines = [
    'Hi — thanks for sharing your project request! To confirm the details before we start, could you answer these quick questions?',
    '',
  ];

  valid.forEach((q, idx) => {
    lines.push(`${idx + 1}. ${q.question.trim()}`);
  });

  lines.push('');
  lines.push('Once these are confirmed, I will send over the final brief and timeline.');
  return lines.join('\n');
}
