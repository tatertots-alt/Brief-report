/**
 * Results workspace organised into three simple tabs: Results, Draft brief, and Questions.
 *
 * What goes in: AnalysisResult, editable state, and action callbacks.
 * What comes out: Summary bar, optional backup mode note, 3 tabs, and clean tab panels.
 * Why it exists: Keeps checked results calm, focused, and easy to scan on desktop and mobile.
 */

import { useState } from 'react';
import { CheckCircle2, Info, RotateCcw, Trash2 } from 'lucide-react';
import type {
  AnalysisResult,
  ClassifiedItem,
  ClientQuestion,
  DeliverableChecklistItem,
  EditableBrief,
} from '../../shared/types';
import { BriefEditor } from './BriefEditor';
import { ItemCardList } from './ItemCardList';
import { QuestionsList } from './QuestionsList';
import { SourceHighlighter } from './SourceHighlighter';

export type ResultsTab = 'results' | 'brief' | 'questions';

interface ResultsScreenProps {
  result: AnalysisResult;
  brief: EditableBrief;
  onChangeBrief: (next: EditableBrief) => void;
  checklist: DeliverableChecklistItem[];
  onChangeChecklist: (next: DeliverableChecklistItem[]) => void;
  questions: ClientQuestion[];
  onChangeQuestions: (next: ClientQuestion[]) => void;
  activeTab: ResultsTab;
  onChangeTab: (tab: ResultsTab) => void;
  onRetry: () => void;
  onNewRequest: () => void;
  onClearAll: () => void;
}

export function ResultsScreen({
  result,
  brief,
  onChangeBrief,
  checklist,
  onChangeChecklist,
  questions,
  onChangeQuestions,
  activeTab,
  onChangeTab,
  onRetry,
  onNewRequest,
  onClearAll,
}: ResultsScreenProps) {
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [pulseKey, setPulseKey] = useState(0);

  const isReadyToStart =
    result.summary.unclearCount === 0 && result.summary.missingCount === 0;

  const handleSelectCard = (item: ClassifiedItem) => {
    setActiveItemId(item.id);
    if (item.quoteVerified) {
      setPulseKey((k) => k + 1);
    }
  };

  const handleSelectItemById = (itemId: string) => {
    onChangeTab('results');
    setActiveItemId(itemId);
    setPulseKey((k) => k + 1);
  };

  const tabs: Array<{ key: ResultsTab; label: string; badge?: string }> = [
    { key: 'results', label: 'Results', badge: String(result.items.length) },
    { key: 'brief', label: 'Draft brief' },
    {
      key: 'questions',
      label: 'Questions',
      badge: isReadyToStart ? 'Ready' : String(questions.length),
    },
  ];

  return (
    <div className="fade-in mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
      {/* Backup mode note */}
      {result.backupMode && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-[#fcd34d] bg-[#fffbeb] px-4 py-3 text-sm text-[#92400e] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>Backup mode is on.</strong>{' '}
              {result.backupReason?.replace(/^Backup mode is on\s*/i, '') ??
                'Results use simple rule-based checks only.'}
            </span>
          </div>

          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#fcd34d] bg-white px-3 py-1.5 text-xs font-semibold text-[#92400e] transition-colors hover:bg-[#fef3c7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Try again</span>
          </button>
        </div>
      )}

      {/* Compact summary card */}
      <div
        data-guide="summary-card"
        className="soft-card flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Brief check
            </h1>
            {isReadyToStart && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-[#86efac] bg-[#ecfdf5] px-2.5 py-0.5 text-xs font-semibold text-[#166534]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Ready to start
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Saved automatically in this browser.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:flex sm:items-center sm:gap-6">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5">
            <span className="text-xl font-bold tabular-nums text-[#166534]">
              {result.summary.confirmedCount}
            </span>
            <span className="text-xs font-semibold text-slate-500">Confirmed</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5">
            <span className="text-xl font-bold tabular-nums text-[#92400e]">
              {result.summary.unclearCount}
            </span>
            <span className="text-xs font-semibold text-slate-500">Unclear</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-1.5">
            <span className="text-xl font-bold tabular-nums text-[#991b1b]">
              {result.summary.missingCount}
            </span>
            <span className="text-xs font-semibold text-slate-500">Missing</span>
          </div>
        </div>
      </div>

      {/* Three simple tabs: Results, Draft brief, Questions */}
      <div
        role="tablist"
        aria-label="BriefReady result tabs"
        data-guide="result-tabs"
        className="flex gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChangeTab(tab.key)}
              className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] ${
                isActive
                  ? 'header-gradient text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span>{tab.label}</span>
              {tab.badge && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : tab.badge === 'Ready'
                      ? 'bg-[#ecfdf5] text-[#166534]'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active tab content */}
      {activeTab === 'results' && (
        <div role="tabpanel" className="fade-in flex flex-col gap-4">
          <p className="text-sm text-slate-600">
            Click any card on the right to highlight its exact words in the original message.
          </p>
          <div
            data-guide="results-panel"
            className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
          >
            <SourceHighlighter
              originalText={result.originalText}
              items={result.items}
              vagueFlags={result.vagueFlags}
              activeItemId={activeItemId}
              pulseKey={pulseKey}
              onSelectItem={handleSelectItemById}
            />
            <ItemCardList
              items={result.items}
              activeItemId={activeItemId}
              onSelectCard={handleSelectCard}
            />
          </div>
        </div>
      )}

      {activeTab === 'brief' && (
        <div role="tabpanel" data-guide="brief-panel" className="flex flex-col gap-3">
          <p className="text-sm text-slate-600">
            Only confirmed details are filled in below. Edit any box, then click <strong>Copy brief</strong>.
          </p>
          <BriefEditor
            brief={brief}
            onChangeBrief={onChangeBrief}
            checklist={checklist}
            onChangeChecklist={onChangeChecklist}
          />
        </div>
      )}

      {activeTab === 'questions' && (
        <div role="tabpanel" data-guide="questions-panel" className="flex flex-col gap-3">
          <p className="text-sm text-slate-600">
            {isReadyToStart
              ? 'Nothing is unclear or missing — you can move forward right away.'
              : 'Review these questions, edit any wording you like, and click Copy questions to send them.'}
          </p>
          <QuestionsList
            questions={questions}
            isReadyToStart={isReadyToStart}
            onChangeQuestions={onChangeQuestions}
            onJumpToItem={handleSelectItemById}
          />
        </div>
      )}

      {/* Calm footer actions */}
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={onNewRequest}
          className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
        >
          Edit original request
        </button>

        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#fca5a5] bg-[#fef2f2] px-5 py-2 text-sm font-semibold text-[#991b1b] transition-colors hover:bg-[#fee2e2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>Clear saved draft</span>
        </button>
      </div>
    </div>
  );
}
