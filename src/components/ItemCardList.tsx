/**
 * Result cards list showing label, short explanation, and exact quote when present.
 *
 * What goes in: Classified items, active item ID, and selection handler.
 * What comes out: Clean filterable list of white rounded cards inside the Results tab.
 * Why it exists: Makes every CONFIRMED, UNCLEAR, and MISSING point easy to scan on desktop and phones.
 */

import { useMemo, useState } from 'react';
import { ArrowUpLeft } from 'lucide-react';
import type { ClassifiedItem, ItemStatus } from '../../shared/types';
import { CATEGORY_SINGULAR } from '../utils/formatters';
import { StatusBadge } from './StatusBadge';

interface ItemCardListProps {
  items: ClassifiedItem[];
  activeItemId: string | null;
  onSelectCard: (item: ClassifiedItem) => void;
}

type StatusFilter = 'all' | ItemStatus;

export function ItemCardList({
  items,
  activeItemId,
  onSelectCard,
}: ItemCardListProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      return true;
    });
  }, [items, statusFilter]);

  return (
    <section aria-label="Checked brief points" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'Confirmed', 'Unclear', 'Missing'] as StatusFilter[]).map((status) => {
            const active = statusFilter === status;
            const count =
              status === 'all'
                ? items.length
                : items.filter((i) => i.status === status).length;

            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span>{status === 'all' ? 'All' : status.toUpperCase()}</span>
                <span className="tabular-nums opacity-75">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="soft-card rounded-2xl p-8 text-center">
          <p className="text-sm text-slate-600">No items in this filter.</p>
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className="mt-3 text-xs font-semibold text-[#0f766e] underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            Show all results
          </button>
        </div>
      ) : (
        <div className="grid gap-3">
          {filteredItems.map((item) => {
            const isSelected = item.id === activeItemId;
            const hasQuote = item.quoteVerified && item.quote !== null;

            return (
              <article key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelectCard(item)}
                  className={`soft-card w-full rounded-2xl p-4 text-left transition-colors hover:border-[#0f766e]/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e] sm:p-5 ${
                    isSelected ? 'border-[#0f766e] ring-1 ring-[#0f766e]/40' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500">
                      {CATEGORY_SINGULAR[item.category]}
                      {item.isExclusion ? ' · Out of scope' : ''}
                    </span>
                    <StatusBadge status={item.status} compact />
                  </div>

                  <h3 className="mt-2 text-[15px] font-semibold leading-snug text-slate-900">
                    {item.statement}
                  </h3>

                  {/* Short explanation shown for every result */}
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {item.statusReason}
                  </p>

                  {/* Exact quote if present */}
                  {hasQuote && (
                    <div className="mt-3 flex flex-col gap-2">
                      <blockquote className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs leading-relaxed text-slate-700">
                        Exact quote: “{item.quote}”
                      </blockquote>
                      <span className="inline-flex items-center gap-1 self-end text-xs font-semibold text-[#0f766e]">
                        <ArrowUpLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        Highlight in original
                      </span>
                    </div>
                  )}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
