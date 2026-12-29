/**
 * Simple one-screen landing view where a user pastes a client request or tries an example.
 *
 * What goes in: Request text, error message, loading state, and callbacks.
 * What comes out: Heading, one-line explanation, Clear/Messy example buttons above the input box,
 *                 input box (max 5,000 chars), privacy line, and "Check brief" button.
 * Why it exists: Keeps the starting screen focused, calm, and effortless to test on phones or desktop.
 */

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Trash2,
} from 'lucide-react';
import { MAX_REQUEST_CHARS } from '../../shared/types';

interface LandingScreenProps {
  requestText: string;
  onChangeText: (value: string) => void;
  onAnalyse: () => void;
  onRunClearExample: () => void;
  onRunMessyExample: () => void;
  onClear: () => void;
  onOpenHowItWorks: () => void;
  hasReadGuide: boolean;
  hasSavedDraft: boolean;
  errorMessage: string | null;
  isSubmitting: boolean;
}

export function LandingScreen({
  requestText,
  onChangeText,
  onAnalyse,
  onRunClearExample,
  onRunMessyExample,
  onClear,
  onOpenHowItWorks,
  hasReadGuide,
  hasSavedDraft,
  errorMessage,
  isSubmitting,
}: LandingScreenProps) {
  const charCount = requestText.length;
  const isTooLong = charCount > MAX_REQUEST_CHARS;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      onAnalyse();
    }
  };

  return (
    <div className="fade-in mx-auto flex w-full max-w-3xl flex-col items-center px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
      <h1 className="font-display text-center text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        Check a client request before you start
      </h1>
      <p className="mt-3 max-w-2xl text-center text-base leading-relaxed text-slate-600">
        Paste a message to separate what is confirmed from what is unclear or missing.
      </p>

      {/* Big, bold first-click "How it works" button above the text box */}
      <div className="mt-6 flex w-full flex-col items-center">
        <button
          type="button"
          onClick={onOpenHowItWorks}
          className={`inline-flex min-h-[60px] w-full max-w-md items-center justify-between gap-4 rounded-2xl px-6 py-3.5 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e2a72] focus-visible:ring-offset-2 ${
            hasReadGuide
              ? 'border-2 border-[#86efac] bg-[#ecfdf5] text-[#166534] hover:bg-[#dcfce7]'
              : 'btn-gradient text-white shadow-md'
          }`}
        >
          <span className="flex items-center gap-3">
            {hasReadGuide ? (
              <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
            ) : (
              <HelpCircle className="h-6 w-6 shrink-0" aria-hidden="true" />
            )}
            <span className="flex flex-col leading-tight">
              <span className="font-cta text-xl font-extrabold tracking-tight sm:text-2xl">
                How it works
              </span>
              <span
                className={`mt-0.5 text-xs font-medium ${
                  hasReadGuide ? 'text-[#14532d]' : 'text-white/90'
                }`}
              >
                {hasReadGuide
                  ? 'Already read — click anytime to view again'
                  : 'Start here first — read this quick guide'}
              </span>
            </span>
          </span>
          <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
        </button>
      </div>

      <div className="soft-card mt-5 w-full rounded-2xl p-5 sm:p-7">
        {/* Two example buttons above the input box */}
        <div
          data-guide="examples"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl p-1 -m-1"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-medium text-slate-500">Try:</span>
            <button
              type="button"
              onClick={onRunClearExample}
              disabled={isSubmitting}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#86efac] bg-[#ecfdf5] px-3.5 py-1.5 text-sm font-semibold text-[#166534] transition-colors hover:bg-[#dcfce7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Clear request</span>
            </button>

            <button
              type="button"
              onClick={onRunMessyExample}
              disabled={isSubmitting}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#fcd34d] bg-[#fffbeb] px-3.5 py-1.5 text-sm font-semibold text-[#92400e] transition-colors hover:bg-[#fef3c7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] disabled:opacity-50"
            >
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              <span>Messy request</span>
            </button>
          </div>

          <span
            className={`text-xs font-medium tabular-nums ${
              isTooLong ? 'text-[#991b1b]' : 'text-slate-500'
            }`}
          >
            {charCount.toLocaleString()} / {MAX_REQUEST_CHARS.toLocaleString()}
          </span>
        </div>

        <label htmlFor="client-request-input" className="sr-only">
          Client project request
        </label>
        <textarea
          id="client-request-input"
          data-guide="input-box"
          value={requestText}
          onChange={(e) => onChangeText(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={7}
          placeholder="Paste a client email, WhatsApp message, or project note here…"
          className={`w-full resize-y rounded-xl border bg-slate-50/70 p-4 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 transition-colors focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]/40 ${
            isTooLong
              ? 'border-[#fca5a5] focus:border-[#991b1b]'
              : 'border-slate-200 focus:border-[#0f766e]'
          }`}
        />

        <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {(requestText.length > 0 || hasSavedDraft) && (
              <button
                type="button"
                onClick={onClear}
                disabled={isSubmitting}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-[#fca5a5] hover:bg-[#fef2f2] hover:text-[#991b1b] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>

          <button
            type="button"
            data-guide="check-button"
            onClick={onAnalyse}
            disabled={isSubmitting}
            className="btn-gradient inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-7 py-2.5 text-base font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e2a72] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            <span>{isSubmitting ? 'Checking…' : 'Check brief'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {errorMessage && (
          <div
            id="request-error-message"
            role="alert"
            className="mt-4 rounded-xl border border-[#fca5a5] bg-[#fef2f2] px-4 py-3 text-sm font-medium text-[#991b1b]"
          >
            {errorMessage}
          </div>
        )}
      </div>
    </div>
  );
}
