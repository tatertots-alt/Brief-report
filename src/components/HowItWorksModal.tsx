/**
 * Plain-English "How it works" guide modal inside BriefReady.
 *
 * What goes in: isOpen flag, onClose callback, and onStartTour callback.
 * What comes out: Calm white rounded dialog explaining BriefReady with zero technical jargon.
 * Why it exists: Makes it easy for anyone visiting the app to understand what it does and browse confidently.
 */

import { useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  HelpCircle,
  ShieldCheck,
  X,
} from 'lucide-react';

interface HowItWorksModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartTour: () => void;
}

const SIMPLE_STEPS = [
  {
    number: 1,
    title: 'Reads sentence by sentence',
    text: 'Splits the pasted message into sentences so every detail stays linked to its exact spot.',
  },
  {
    number: 2,
    title: 'Spots fuzzy words',
    text: 'Flags open-ended words like “modern”, “simple”, “ASAP”, “soon”, “maybe”, or “isn’t huge”.',
  },
  {
    number: 3,
    title: 'Pulls out key details',
    text: 'Finds what needs to be built, features, limits, things left out, dates, and who does what.',
  },
  {
    number: 4,
    title: 'Checks every quote word-for-word',
    text: 'Drops any quote that does not actually appear in the original message so nothing is guessed.',
  },
  {
    number: 5,
    title: 'Adds a clear label',
    text: 'Labels each point Confirmed, Unclear, or Missing using both colour and words.',
  },
  {
    number: 6,
    title: 'Checks 8 essentials',
    text: 'Makes sure pages, features, content, deadline, done criteria, roles, budget, and hosting are covered.',
  },
  {
    number: 7,
    title: 'Picks up to 5 questions',
    text: 'Lists the most important questions to ask first — or shows “Ready to start” when everything is clear.',
  },
  {
    number: 8,
    title: 'Writes your draft brief',
    text: 'Builds an editable brief and checklist from Confirmed points only. Anything else reads “To be confirmed”.',
  },
];

const WATCH_OUT_ITEMS = [
  'The built-in backup checker turns on automatically if the AI is slow or turned off — a small yellow note will tell you.',
  'Always skim your Results tab before sending, especially for unusual dates, budgets, or “we don’t need X” wording.',
  'Drafts are saved only inside this browser on this device. Use Clear to wipe them whenever you want.',
  'When the AI is active, pasted text may be sent to an external AI service — remove passwords or private details first.',
];

export function HowItWorksModal({
  isOpen,
  onClose,
  onStartTour,
}: HowItWorksModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-it-works-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="fade-in soft-card relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-5 sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2
              id="how-it-works-title"
              className="font-display text-2xl font-bold text-slate-900"
            >
              How BriefReady works
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              A quick plain-English guide to browsing and checking a client request.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="shrink-0 rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* 3 Labels explained */}
        <section className="mt-5">
          <h3 className="text-sm font-bold text-slate-900">What the 3 labels mean</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#86efac] bg-[#ecfdf5] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#166534]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>CONFIRMED</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#14532d]">
                Copied directly from the message and clear. Goes into your draft brief.
              </p>
            </div>

            <div className="rounded-xl border border-[#fcd34d] bg-[#fffbeb] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#92400e]">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                <span>UNCLEAR</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#78350f]">
                Found in the message, but uses fuzzy words, guesses, or clashing dates.
              </p>
            </div>

            <div className="rounded-xl border border-[#fca5a5] bg-[#fef2f2] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#991b1b]">
                <HelpCircle className="h-4 w-4" aria-hidden="true" />
                <span>MISSING</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#7f1d1d]">
                An important detail was left out (or a quote could not be verified).
              </p>
            </div>
          </div>
        </section>

        {/* 8 simple steps */}
        <section className="mt-6 border-t border-slate-100 pt-5">
          <h3 className="text-sm font-bold text-slate-900">What happens when you check a brief</h3>
          <ol className="mt-3 grid gap-3 sm:grid-cols-2">
            {SIMPLE_STEPS.map((step) => (
              <li
                key={step.number}
                className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <span className="header-gradient flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums text-white">
                  {step.number}
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-900">{step.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    {step.text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Things to keep in mind */}
        <section className="mt-6 border-t border-slate-100 pt-5">
          <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-[#0f766e]" aria-hidden="true" />
            <span>Good to know</span>
          </div>
          <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-600">
            {WATCH_OUT_ITEMS.map((note) => (
              <li key={note} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0f766e]" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Actions */}
        <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => {
              onClose();
              onStartTour();
            }}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[#0f766e]/30 bg-[#ecfdf5] px-4 py-2 text-sm font-semibold text-[#0f766e] transition-colors hover:bg-[#dcfce7] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Start Guide light tour</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="btn-gradient inline-flex min-h-[42px] items-center justify-center rounded-xl px-6 py-2 text-sm font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e2a72] focus-visible:ring-offset-2"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
