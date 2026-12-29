/**
 * Shared types for BriefReady.
 *
 * What goes in: Nothing (type definitions and shared constants only).
 * What comes out: TypeScript types shared by the backend pipeline, Vercel function, and frontend UI.
 * Why it exists: Keeps data shapes and limits in one place so server and browser always agree.
 */

export const MAX_REQUEST_CHARS = 5_000;
export const MAX_CLIENT_QUESTIONS = 5;

export type ItemCategory =
  | 'deliverable'
  | 'feature'
  | 'constraint'
  | 'date'
  | 'responsibility';

export type ItemStatus = 'Confirmed' | 'Unclear' | 'Missing';

export type GapKey =
  | 'pages'
  | 'features'
  | 'content'
  | 'deadline'
  | 'definitionOfDone'
  | 'responsibilities'
  | 'budget'
  | 'hosting';

export type PipelineStepId =
  | 'segment'
  | 'vagueness'
  | 'extract'
  | 'verify'
  | 'classify'
  | 'gaps'
  | 'prioritise'
  | 'compose';

export type PipelineStepStatus = 'pending' | 'running' | 'done' | 'error';

export interface SentenceSpan {
  index: number;
  text: string;
  start: number;
  end: number;
}

export interface VagueFlag {
  id: string;
  word: string;
  matchedText: string;
  start: number;
  end: number;
  reason: string;
  followUpQuestion: string;
  impactOnScope: number;
  uncertainty: number;
}

export interface RawExtractedItem {
  category: ItemCategory;
  statement: string;
  quote: string;
  isExclusion?: boolean;
  contradictionNote?: string;
  followUpQuestion?: string;
  impactOnScope?: number;
}

export interface VerifiedItem {
  id: string;
  category: ItemCategory;
  statement: string;
  quote: string | null;
  quoteVerified: boolean;
  quoteDroppedReason: string | null;
  start: number | null;
  end: number | null;
  isExclusion: boolean;
  contradictionNote: string | null;
  followUpQuestion: string | null;
  impactOnScope: number;
}

export interface ClassifiedItem extends VerifiedItem {
  status: ItemStatus;
  statusReason: string;
  relatedVagueFlags: VagueFlag[];
  uncertainty: number;
  gapKey: GapKey | null;
  suggestedQuestion: string | null;
}

export interface GapDefinition {
  key: GapKey;
  label: string;
  category: ItemCategory;
  question: string;
  impactOnScope: number;
  reason: string;
}

export interface ClientQuestion {
  id: string;
  question: string;
  category: ItemCategory | 'general';
  sourceStatus: ItemStatus;
  impactOnScope: number;
  uncertainty: number;
  score: number;
  rankingReason: string;
  relatedItemId: string | null;
  relatedQuote: string | null;
}

export interface DeliverableChecklistItem {
  id: string;
  label: string;
  checked: boolean;
  sourceQuote: string | null;
}

export interface EditableBrief {
  projectGoal: string;
  deliverables: string;
  pagesOrScreens: string;
  keyFeatures: string;
  constraints: string;
  exclusions: string;
  content: string;
  deadline: string;
  budget: string;
  hosting: string;
  responsibilities: string;
  definitionOfDone: string;
  openNotes: string;
}

export interface PipelineStepMeta {
  id: PipelineStepId;
  order: number;
  title: string;
  description: string;
}

export interface PipelineProgressEvent {
  type: 'step' | 'result' | 'error';
  step?: PipelineStepId;
  status?: PipelineStepStatus;
  summary?: string;
  result?: AnalysisResult;
  message?: string;
}

export interface AnalysisSummary {
  sentenceCount: number;
  vagueCount: number;
  extractedCount: number;
  verifiedQuoteCount: number;
  droppedQuoteCount: number;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  gapCount: number;
  questionCount: number;
}

export interface AnalysisResult {
  originalText: string;
  backupMode: boolean;
  backupReason: string | null;
  modelUsed: string;
  sentences: SentenceSpan[];
  vagueFlags: VagueFlag[];
  items: ClassifiedItem[];
  questions: ClientQuestion[];
  brief: EditableBrief;
  deliverablesChecklist: DeliverableChecklistItem[];
  summary: AnalysisSummary;
  analysedAt: string;
}

export const PIPELINE_STEPS: PipelineStepMeta[] = [
  {
    id: 'segment',
    order: 1,
    title: 'Split into sentences',
    description: 'Finds each sentence with its exact character positions.',
  },
  {
    id: 'vagueness',
    order: 2,
    title: 'Flag vague words',
    description: 'Checks for words like modern, simple, ASAP, quickly, soon, and user-friendly.',
  },
  {
    id: 'extract',
    order: 3,
    title: 'Extract key points',
    description: 'Finds deliverables, features, constraints, exclusions, dates, and responsibilities.',
  },
  {
    id: 'verify',
    order: 4,
    title: 'Verify every quote',
    description: 'Drops any quote that does not appear verbatim in the original text.',
  },
  {
    id: 'classify',
    order: 5,
    title: 'Label certainty',
    description: 'Marks each point CONFIRMED, UNCLEAR, or MISSING.',
  },
  {
    id: 'gaps',
    order: 6,
    title: 'Check missing decisions',
    description: 'Checks pages, features, content, deadline, done criteria, roles, budget, and hosting.',
  },
  {
    id: 'prioritise',
    order: 7,
    title: 'Rank client questions',
    description: 'Picks up to 5 highest-priority questions based on impact and uncertainty.',
  },
  {
    id: 'compose',
    order: 8,
    title: 'Build draft brief',
    description: 'Creates the brief and checklist from CONFIRMED items only.',
  },
];

export const CLEAR_EXAMPLE_REQUEST = `Hi, our project goal is to let customers see our menu and order cakes online. The deliverables are one responsive website and an order form. Pages: Home, Menu, Order, About and Contact. Key features: online cake order form, photo gallery, WhatsApp button and Google Map. Constraints: it must work well on mobile and use our existing logo and brown-and-cream colours. Out of scope: no online payment and no mobile app. I will send all text and photos by 8 January 2027. The website must be live by 5 February 2027. The budget is ₹40,000, fixed. We will host on Hostinger, on an account I own and pay for. You handle design and development, I provide content and give final approval. It is done when all five pages are live, orders reach our email and I approve it in writing. - Neha`;

export const MESSY_EXAMPLE_REQUEST = `hey, we need the website up soon, ideally before the sale. make it modern but not too modern. maybe a gallery and online orders? budget isnt huge. not sure about the logo, will see. thx, Ravi`;

export const EXAMPLE_REQUEST = MESSY_EXAMPLE_REQUEST;
