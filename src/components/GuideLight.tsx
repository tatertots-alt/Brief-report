/**
 * Calm "Guide light" step-by-step spotlight tour.
 *
 * What goes in: Array of GuideStep objects, open flag, onStepChange, and onClose callback.
 * What comes out: A soft dimmed overlay with a clear spotlight cutout around the active element
 *                 and a readable white instruction card with Back, Next, and Close controls.
 * Why it exists: Gently lights up one part of the page at a time so first-time users know exactly where to click.
 */

import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';

export interface GuideStep {
  id: string;
  target: string; // matches data-guide="..." attribute
  title: string;
  description: string;
  onEnter?: () => void;
}

interface GuideLightProps {
  steps: GuideStep[];
  isOpen: boolean;
  onClose: () => void;
}

interface HighlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PAD = 8;

export function GuideLight({ steps, isOpen, onClose }: GuideLightProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<HighlightRect | null>(null);

  const currentStep = steps[stepIndex];

  // Reset to step 0 whenever the tour opens or the step list changes length.
  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen, steps]);

  const measureTarget = useCallback(() => {
    if (!currentStep) {
      setRect(null);
      return;
    }
    const el = document.querySelector<HTMLElement>(
      `[data-guide="${currentStep.target}"]`
    );
    if (!el) {
      setRect(null);
      return;
    }
    const box = el.getBoundingClientRect();
    setRect({
      top: Math.max(4, box.top - PAD),
      left: Math.max(4, box.left - PAD),
      width: Math.min(window.innerWidth - 8, box.width + PAD * 2),
      height: box.height + PAD * 2,
    });
  }, [currentStep]);

  // Run optional onEnter (e.g. switch tab), scroll element into view, and measure position.
  useEffect(() => {
    if (!isOpen || !currentStep) return;

    if (currentStep.onEnter) {
      currentStep.onEnter();
    }

    const scrollTimer = window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(
        `[data-guide="${currentStep.target}"]`
      );
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      // Measure once after short delay so scroll & fade settle.
      window.setTimeout(measureTarget, 220);
      measureTarget();
    }, 60);

    const handleViewportChange = () => measureTarget();
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);

    return () => {
      window.clearTimeout(scrollTimer);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [isOpen, currentStep, measureTarget]);

  // Keyboard support: Escape closes, ArrowRight advances, ArrowLeft goes back.
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        setStepIndex((i) => (i < steps.length - 1 ? i + 1 : i));
      }
      if (e.key === 'ArrowLeft') {
        setStepIndex((i) => (i > 0 ? i - 1 : i));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose, steps.length]);

  if (!isOpen || !currentStep) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  // Position the calm guide card cleanly inside the viewport (bottom on small screens, smartly above/below on desktop).
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  let cardStyle: React.CSSProperties | undefined;

  if (!isMobile && rect) {
    const spaceBelow = window.innerHeight - (rect.top + rect.height);
    const spaceAbove = rect.top;
    const preferredLeft = Math.min(
      Math.max(16, rect.left),
      window.innerWidth - 360
    );

    if (spaceBelow >= 210) {
      cardStyle = { top: rect.top + rect.height + 14, left: preferredLeft };
    } else if (spaceAbove >= 210) {
      cardStyle = {
        bottom: window.innerHeight - rect.top + 14,
        left: preferredLeft,
      };
    } else {
      cardStyle = { bottom: 20, right: 20 };
    }
  }

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label="Guide light tour"
    >
      {/* Clickable calm backdrop */}
      <button
        type="button"
        aria-label="Close guide light"
        onClick={onClose}
        className={`absolute inset-0 cursor-default ${
          rect ? 'bg-transparent' : 'bg-slate-900/45'
        }`}
      />

      {/* Soft spotlight frame around the active item — calm ring, no neon or bounce */}
      {rect && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-2xl border-2 border-[#0f766e] transition-all duration-300 ease-out"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.42)',
          }}
        />
      )}

      {/* White callout card */}
      <div
        style={cardStyle}
        className={`fade-in soft-card fixed z-10 w-[calc(100vw-2rem)] max-w-[344px] rounded-2xl border-[#0f766e]/25 p-4 shadow-xl sm:p-5 ${
          isMobile || !rect
            ? 'bottom-4 left-1/2 -translate-x-1/2 sm:bottom-6'
            : ''
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <span className="inline-flex items-center rounded-md bg-[#ecfdf5] px-2 py-0.5 text-[11px] font-bold tabular-nums text-[#0f766e]">
            Guide {stepIndex + 1} of {steps.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide light"
            className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <h3 className="font-display mt-2.5 text-base font-bold text-slate-900">
          {currentStep.title}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-slate-600">
          {currentStep.description}
        </p>

        {/* Progress dots + Back / Next buttons */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {steps.map((s, idx) => (
              <span
                key={s.id}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  idx === stepIndex
                    ? 'w-5 bg-[#0f766e]'
                    : 'w-1.5 bg-slate-200'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onClose();
                } else {
                  setStepIndex((i) => i + 1);
                }
              }}
              className="btn-gradient inline-flex min-h-[36px] items-center gap-1 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e2a72]"
            >
              <span>{isLast ? 'Done' : 'Next'}</span>
              {!isLast && <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
