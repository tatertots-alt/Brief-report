/**
 * Calm progress view shown while the server checks the request step by step.
 *
 * What goes in: Real-time step status map, error message, and cancel callback.
 * What comes out: White rounded checklist with indigo-to-teal progress bar.
 * Why it exists: Shows real server progress without fake timers.
 */

import { AlertCircle, Check, Circle, Loader2 } from 'lucide-react';
import {
  PIPELINE_STEPS,
  type PipelineStepId,
  type PipelineStepStatus,
} from '../../shared/types';

export type StepStateMap = Record<
  PipelineStepId,
  {
    status: PipelineStepStatus;
    summary?: string;
  }
>;

interface PipelineProgressProps {
  stepStates: StepStateMap;
  errorMessage: string | null;
  onCancel: () => void;
}

export function PipelineProgress({
  stepStates,
  errorMessage,
  onCancel,
}: PipelineProgressProps) {
  const doneCount = PIPELINE_STEPS.filter(
    (s) => stepStates[s.id]?.status === 'done'
  ).length;
  const percent = Math.round((doneCount / PIPELINE_STEPS.length) * 100);

  return (
    <div className="fade-in mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pb-16 pt-12 sm:px-6">
      <div className="text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
          Checking your brief
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          {doneCount} of {PIPELINE_STEPS.length} steps finished.
        </p>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className="header-gradient h-full rounded-full transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>

      <ol className="soft-card divide-y divide-slate-100 rounded-2xl p-2 sm:p-3">
        {PIPELINE_STEPS.map((step) => {
          const state = stepStates[step.id] ?? { status: 'pending' as PipelineStepStatus };
          const isRunning = state.status === 'running';
          const isDone = state.status === 'done';
          const isError = state.status === 'error';

          return (
            <li
              key={step.id}
              className={`flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors sm:px-4 ${
                isRunning
                  ? 'bg-slate-50'
                  : isDone
                  ? 'bg-[#ecfdf5]/60'
                  : isError
                  ? 'bg-[#fef2f2]/70'
                  : ''
              }`}
            >
              <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                {isDone ? (
                  <Check className="h-4 w-4 text-[#166534]" aria-hidden="true" />
                ) : isRunning ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#0f766e]" aria-hidden="true" />
                ) : isError ? (
                  <AlertCircle className="h-4 w-4 text-[#991b1b]" aria-hidden="true" />
                ) : (
                  <Circle className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span
                    className={`text-sm font-semibold ${
                      isDone
                        ? 'text-[#166534]'
                        : isRunning
                        ? 'text-[#2e2a72]'
                        : isError
                        ? 'text-[#991b1b]'
                        : 'text-slate-500'
                    }`}
                  >
                    {step.order}. {step.title}
                  </span>
                  {state.summary && (
                    <span className="text-xs font-medium tabular-nums text-slate-500">
                      {state.summary}
                    </span>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-[#fca5a5] bg-[#fef2f2] px-4 py-3 text-sm font-medium text-[#991b1b]"
        >
          {errorMessage}
        </div>
      )}

      <div className="flex justify-center">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
