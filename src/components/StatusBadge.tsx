/**
 * Accessible status badge for CONFIRMED, UNCLEAR, and MISSING labels.
 *
 * What goes in: ItemStatus and optional compact flag.
 * What comes out: Green, amber, or soft red badge always showing both word and icon.
 * Why it exists: Ensures status is immediately clear without relying on colour alone.
 */

import { AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';
import type { ItemStatus } from '../../shared/types';

interface StatusBadgeProps {
  status: ItemStatus;
  compact?: boolean;
}

const STATUS_STYLES: Record<
  ItemStatus,
  {
    wrapper: string;
    label: string;
    Icon: typeof CheckCircle2;
  }
> = {
  Confirmed: {
    wrapper: 'bg-[#ecfdf5] text-[#166534] border border-[#86efac]',
    label: 'CONFIRMED',
    Icon: CheckCircle2,
  },
  Unclear: {
    wrapper: 'bg-[#fffbeb] text-[#92400e] border border-[#fcd34d]',
    label: 'UNCLEAR',
    Icon: AlertTriangle,
  },
  Missing: {
    wrapper: 'bg-[#fef2f2] text-[#991b1b] border border-[#fca5a5]',
    label: 'MISSING',
    Icon: HelpCircle,
  },
};

export function StatusBadge({ status, compact = false }: StatusBadgeProps) {
  const { wrapper, label, Icon } = STATUS_STYLES[status];

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg font-semibold tracking-wide ${wrapper} ${
        compact ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      }`}
    >
      <Icon className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
