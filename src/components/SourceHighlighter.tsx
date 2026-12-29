/**
 * Original request viewer shown beside the extracted result cards.
 *
 * What goes in: Unchanged originalText, classified items, vague flags, active item ID, and click handler.
 * What comes out: White rounded card showing the exact original text with green (CONFIRMED) and amber (UNCLEAR) highlights.
 * Why it exists: Lets the user verify every quote directly against the original message.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import type { ClassifiedItem, VagueFlag } from '../../shared/types';

interface SourceHighlighterProps {
  originalText: string;
  items: ClassifiedItem[];
  vagueFlags: VagueFlag[];
  activeItemId: string | null;
  pulseKey: number;
  onSelectItem: (itemId: string) => void;
}

interface TextSegment {
  key: string;
  text: string;
  start: number;
  end: number;
  primaryItem: ClassifiedItem | null;
  vagueFlag: VagueFlag | null;
}

function buildSegments(
  originalText: string,
  items: ClassifiedItem[],
  vagueFlags: VagueFlag[],
  activeItemId: string | null,
  showVagueWords: boolean
): TextSegment[] {
  const verifiedItems = items.filter(
    (item): item is ClassifiedItem & { start: number; end: number } =>
      item.quoteVerified && item.start !== null && item.end !== null && item.end > item.start
  );

  const boundaries = new Set<number>([0, originalText.length]);
  for (const item of verifiedItems) {
    boundaries.add(Math.max(0, Math.min(originalText.length, item.start)));
    boundaries.add(Math.max(0, Math.min(originalText.length, item.end)));
  }
  if (showVagueWords) {
    for (const flag of vagueFlags) {
      boundaries.add(Math.max(0, Math.min(originalText.length, flag.start)));
      boundaries.add(Math.max(0, Math.min(originalText.length, flag.end)));
    }
  }

  const sortedPoints = Array.from(boundaries).sort((a, b) => a - b);
  const segments: TextSegment[] = [];

  for (let i = 0; i < sortedPoints.length - 1; i += 1) {
    const start = sortedPoints[i];
    const end = sortedPoints[i + 1];
    if (end <= start) continue;

    const coveringItems = verifiedItems.filter(
      (item) => item.start <= start && item.end >= end
    );

    let primaryItem: ClassifiedItem | null = null;
    if (coveringItems.length > 0) {
      coveringItems.sort((a, b) => {
        if (a.id === activeItemId) return -1;
        if (b.id === activeItemId) return 1;
        if (a.status !== b.status) return a.status === 'Unclear' ? -1 : 1;
        return (a.end - a.start) - (b.end - b.start);
      });
      primaryItem = coveringItems[0];
    }

    const vagueFlag = showVagueWords
      ? vagueFlags.find((f) => f.start <= start && f.end >= end) ?? null
      : null;

    segments.push({
      key: `seg-${start}-${end}`,
      text: originalText.slice(start, end),
      start,
      end,
      primaryItem,
      vagueFlag,
    });
  }

  return segments;
}

export function SourceHighlighter({
  originalText,
  items,
  vagueFlags,
  activeItemId,
  pulseKey,
  onSelectItem,
}: SourceHighlighterProps) {
  const [showVagueWords, setShowVagueWords] = useState(true);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const firstMatchRef = useRef<HTMLButtonElement | null>(null);

  const segments = useMemo(
    () => buildSegments(originalText, items, vagueFlags, activeItemId, showVagueWords),
    [originalText, items, vagueFlags, activeItemId, showVagueWords]
  );

  useEffect(() => {
    if (!activeItemId || pulseKey === 0) return;

    setHighlightedId(activeItemId);
    const el = firstMatchRef.current;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    const timer = window.setTimeout(() => {
      setHighlightedId((current) => (current === activeItemId ? null : current));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [activeItemId, pulseKey]);

  const seenActiveStart = new Set<string>();

  return (
    <section
      id="source-request"
      aria-label="Original client request"
      className="soft-card flex flex-col rounded-2xl p-5 sm:p-6 lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)]"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Original request
          </h2>
          <p className="text-xs text-slate-500">
            Click any highlighted phrase to match it with a result.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowVagueWords((prev) => !prev)}
          aria-pressed={showVagueWords}
          className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] ${
            showVagueWords
              ? 'border-[#fcd34d] bg-[#fffbeb] text-[#92400e]'
              : 'border-slate-200 bg-slate-50 text-slate-600'
          }`}
        >
          {showVagueWords ? 'Vague words: On' : 'Vague words: Off'}
        </button>
      </div>

      <div className="mb-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-4 rounded-sm border-b-2 border-[#16a34a] bg-[#dcfce7]" />
          Confirmed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-4 rounded-sm border-b-2 border-dashed border-[#d97706] bg-[#fef3c7]" />
          Unclear
        </span>
        {showVagueWords && vagueFlags.length > 0 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-4 border-b-2 border-dotted border-[#d97706]" />
            Vague ({vagueFlags.length})
          </span>
        )}
      </div>

      <div className="overflow-y-auto pr-1 text-[15px] leading-[1.85] text-slate-800 whitespace-pre-wrap break-words">
        {segments.map((seg, idx) => {
          if (!seg.primaryItem) {
            if (seg.vagueFlag) {
              return (
                <span
                  key={seg.key}
                  title={`${seg.vagueFlag.word}: ${seg.vagueFlag.reason}`}
                  className="decoration-[#d97706] underline decoration-dotted decoration-2 underline-offset-4"
                >
                  {seg.text}
                </span>
              );
            }
            return <span key={seg.key}>{seg.text}</span>;
          }

          const item = seg.primaryItem;
          const prevItem = segments[idx - 1]?.primaryItem;
          const nextItem = segments[idx + 1]?.primaryItem;
          const isStartOfRun = prevItem?.id !== item.id;
          const isEndOfRun = nextItem?.id !== item.id;

          const isActive = item.id === activeItemId;
          const isFading = item.id === highlightedId;
          const isFirstActiveSlice = isActive && !seenActiveStart.has(item.id);
          if (isFirstActiveSlice) {
            seenActiveStart.add(item.id);
          }

          const highlightClass =
            item.status === 'Confirmed' ? 'highlight-confirmed' : 'highlight-unclear';

          return (
            <button
              key={seg.key}
              ref={isFirstActiveSlice ? firstMatchRef : undefined}
              type="button"
              onClick={() => onSelectItem(item.id)}
              title={`${item.status.toUpperCase()}: ${item.statement}`}
              className={`inline cursor-pointer py-[1px] text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] ${highlightClass} ${
                isStartOfRun ? 'rounded-l-[4px] pl-1' : ''
              } ${isEndOfRun ? 'rounded-r-[4px] pr-1' : ''} ${
                isActive ? 'ring-1 ring-[#0f766e]' : ''
              } ${isFading ? 'phrase-active-fade' : ''} ${
                seg.vagueFlag ? 'decoration-[#d97706] underline decoration-dotted decoration-2 underline-offset-4' : ''
              }`}
            >
              {seg.text}
            </button>
          );
        })}
      </div>
    </section>
  );
}
