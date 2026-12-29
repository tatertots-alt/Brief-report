/**
 * Questions tab showing full question text in every card, or "Ready to start" when nothing is unclear or missing.
 *
 * What goes in: ClientQuestion array, isReadyToStart flag, change handler, and optional jump callback.
 * What comes out: Green "Ready to start" card OR up to 5 editable full-text question cards with Copy button.
 * Why it exists: Keeps follow-up questions completely readable without truncation on desktop and mobile.
 */

import { useState } from 'react';
import { Check, CheckCircle2, Copy, Pencil, Plus, Trash2 } from 'lucide-react';
import { MAX_CLIENT_QUESTIONS, type ClientQuestion } from '../../shared/types';
import { formatQuestionsForCopy } from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

interface QuestionsListProps {
  questions: ClientQuestion[];
  isReadyToStart: boolean;
  onChangeQuestions: (next: ClientQuestion[]) => void;
  onJumpToItem?: (itemId: string) => void;
}

export function QuestionsList({
  questions,
  isReadyToStart,
  onChangeQuestions,
  onJumpToItem,
}: QuestionsListProps) {
  const [copied, setCopied] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const handleCopyQuestions = async () => {
    const text = formatQuestionsForCopy(questions);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleEditQuestion = (id: string, value: string) => {
    onChangeQuestions(
      questions.map((q) => (q.id === id ? { ...q, question: value } : q))
    );
  };

  const handleDeleteQuestion = (id: string) => {
    onChangeQuestions(questions.filter((q) => q.id !== id));
    if (editingId === id) setEditingId(null);
  };

  const handleAddQuestion = () => {
    if (questions.length >= MAX_CLIENT_QUESTIONS) return;
    const newId = `q-custom-${Date.now()}`;
    onChangeQuestions([
      ...questions,
      {
        id: newId,
        question: '',
        category: 'general',
        sourceStatus: 'Missing',
        impactOnScope: 3,
        uncertainty: 4,
        score: 12,
        rankingReason: 'Added by you.',
        relatedItemId: null,
        relatedQuote: null,
      },
    ]);
    setEditingId(newId);
  };

  if (isReadyToStart) {
    return (
      <section
        aria-label="Ready to start"
        className="soft-card fade-in rounded-2xl border-[#86efac] bg-[#ecfdf5]/70 p-8 text-center sm:p-12"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#dcfce7] text-[#166534]">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="font-display mt-4 text-2xl font-bold text-[#166534]">
          Ready to start
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#14532d]">
          Every point in this request is confirmed, with nothing unclear or missing. No client questions are needed.
        </p>
      </section>
    );
  }

  return (
    <section aria-label="Client questions" className="fade-in flex flex-col gap-4">
      <div className="soft-card flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Questions for the client
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Top {questions.length} of up to {MAX_CLIENT_QUESTIONS} most important questions to ask before starting.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyQuestions}
          className="btn-gradient inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 py-2.5 text-sm font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e2a72] focus-visible:ring-offset-2"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Copied questions</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" aria-hidden="true" />
              <span>Copy questions</span>
            </>
          )}
        </button>
      </div>

      {questions.length === 0 ? (
        <div className="soft-card rounded-2xl p-6 text-center">
          <p className="text-sm text-slate-600">
            No questions left. Add one below if you still want to ask the client something.
          </p>
        </div>
      ) : (
        <ol className="grid gap-3">
          {questions.map((q, index) => {
            const isEditing = editingId === q.id;

            return (
              <li key={q.id} className="soft-card rounded-2xl p-5">
                <div className="flex items-start gap-3">
                  <span className="header-gradient flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums text-white">
                    {index + 1}
                  </span>

                  <div className="min-w-0 flex-1 space-y-2.5">
                    {isEditing ? (
                      <div className="space-y-2">
                        <label htmlFor={`question-${q.id}`} className="sr-only">
                          Edit question {index + 1}
                        </label>
                        <textarea
                          id={`question-${q.id}`}
                          rows={3}
                          value={q.question}
                          onChange={(e) => handleEditQuestion(q.id, e.target.value)}
                          placeholder="Write your question for the client…"
                          className="w-full resize-y rounded-xl border border-[#0f766e]/40 bg-slate-50 px-3.5 py-2.5 text-[15px] leading-relaxed text-slate-900 focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]/40"
                        />
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0f766e] px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Done</span>
                        </button>
                      </div>
                    ) : (
                      /* Full question text always displayed cleanly with zero clipping */
                      <p className="text-[15px] font-medium leading-relaxed text-slate-900 whitespace-pre-wrap break-words">
                        {q.question || 'Click Edit to write this question.'}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={q.sourceStatus} compact />
                        <span>{q.rankingReason}</span>
                        {q.relatedItemId && q.relatedQuote && onJumpToItem && (
                          <button
                            type="button"
                            onClick={() => onJumpToItem(q.relatedItemId!)}
                            className="font-semibold text-[#0f766e] underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                          >
                            Find quote
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {!isEditing && (
                          <button
                            type="button"
                            onClick={() => setEditingId(q.id)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(q.id)}
                          aria-label={`Remove question ${index + 1}`}
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-[#fef2f2] hover:text-[#991b1b] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {questions.length < MAX_CLIENT_QUESTIONS && (
        <div>
          <button
            type="button"
            onClick={handleAddQuestion}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0f766e] transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add question</span>
          </button>
        </div>
      )}
    </section>
  );
}
