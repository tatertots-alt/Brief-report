/**
 * Pipeline orchestrator for BriefReady.
 *
 * What goes in: The raw client request string and an optional progress callback.
 * What comes out: A complete AnalysisResult object with live step-by-step progress events.
 * Why it exists: Connects steps 1–8 in order and never logs the pasted client text.
 */

import type {
  AnalysisResult,
  PipelineStepId,
  PipelineStepStatus,
} from '../../shared/types.ts';
import { classifyItems } from './classify.ts';
import { composeBrief } from './compose.ts';
import { extractItems } from './extract.ts';
import { detectGaps } from './gaps.ts';
import { prioritiseQuestions } from './prioritise.ts';
import { segmentText } from './segment.ts';
import { detectVagueness } from './vagueness.ts';
import { verifyQuotes } from './verify.ts';

export type ProgressReporter = (
  step: PipelineStepId,
  status: PipelineStepStatus,
  summary?: string
) => void;

export async function runPipeline(
  rawText: string,
  onProgress?: ProgressReporter
): Promise<AnalysisResult> {
  const report: ProgressReporter = (step, status, summary) => {
    if (onProgress) onProgress(step, status, summary);
  };

  report('segment', 'running');
  const sentences = segmentText(rawText);
  report('segment', 'done', `${sentences.length} sentence${sentences.length === 1 ? '' : 's'}`);

  report('vagueness', 'running');
  const vagueFlags = detectVagueness(rawText);
  report('vagueness', 'done', `${vagueFlags.length} vague word${vagueFlags.length === 1 ? '' : 's'}`);

  report('extract', 'running', 'Extracting key points…');
  const extraction = await extractItems(rawText, sentences);
  report(
    'extract',
    'done',
    extraction.usedBackupMode
      ? `${extraction.items.length} items (backup mode)`
      : `${extraction.items.length} items extracted`
  );

  report('verify', 'running');
  const verifiedItems = verifyQuotes(extraction.items, rawText);
  const verifiedQuoteCount = verifiedItems.filter((i) => i.quoteVerified).length;
  const droppedQuoteCount = verifiedItems.length - verifiedQuoteCount;
  report(
    'verify',
    'done',
    droppedQuoteCount > 0
      ? `${verifiedQuoteCount} verified, ${droppedQuoteCount} dropped`
      : `${verifiedQuoteCount} verified verbatim`
  );

  report('classify', 'running');
  const classified = classifyItems(verifiedItems, vagueFlags);
  const confirmedCount = classified.filter((i) => i.status === 'Confirmed').length;
  const unclearCount = classified.filter((i) => i.status === 'Unclear').length;
  report('classify', 'done', `${confirmedCount} confirmed, ${unclearCount} unclear`);

  report('gaps', 'running');
  const gapResult = detectGaps(classified, rawText);
  const allItems = gapResult.items;
  report('gaps', 'done', `${gapResult.addedCount} missing decision${gapResult.addedCount === 1 ? '' : 's'}`);

  report('prioritise', 'running');
  const questions = prioritiseQuestions(allItems, vagueFlags);
  report('prioritise', 'done', `Top ${questions.length} question${questions.length === 1 ? '' : 's'}`);

  report('compose', 'running');
  const { brief, deliverablesChecklist } = composeBrief(allItems, questions);
  report('compose', 'done', 'Draft brief ready');

  const missingCount = allItems.filter((i) => i.status === 'Missing').length;

  return {
    originalText: rawText,
    backupMode: extraction.usedBackupMode,
    backupReason: extraction.backupReason,
    modelUsed: extraction.modelUsed,
    sentences,
    vagueFlags,
    items: allItems,
    questions,
    brief,
    deliverablesChecklist,
    summary: {
      sentenceCount: sentences.length,
      vagueCount: vagueFlags.length,
      extractedCount: extraction.items.length,
      verifiedQuoteCount,
      droppedQuoteCount,
      confirmedCount,
      unclearCount,
      missingCount,
      gapCount: gapResult.addedCount,
      questionCount: questions.length,
    },
    analysedAt: new Date().toISOString(),
  };
}
