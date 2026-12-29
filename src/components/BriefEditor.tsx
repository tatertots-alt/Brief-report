/**
 * Editable draft brief and deliverables checklist shown in the "Draft brief" tab.
 *
 * What goes in: Draft EditableBrief (CONFIRMED items only), editable checklist, and change handlers.
 * What comes out: White rounded card with editable fields, checklist rows, and gradient Copy brief button.
 * Why it exists: Copies the user's latest edited brief and checklist accurately.
 */

import { useState } from 'react';
import { Check, Copy, Plus, Trash2 } from 'lucide-react';
import type { DeliverableChecklistItem, EditableBrief } from '../../shared/types';
import { BRIEF_FIELD_LABELS, formatBriefForCopy } from '../utils/formatters';

interface BriefEditorProps {
  brief: EditableBrief;
  onChangeBrief: (next: EditableBrief) => void;
  checklist: DeliverableChecklistItem[];
  onChangeChecklist: (next: DeliverableChecklistItem[]) => void;
}

export function BriefEditor({
  brief,
  onChangeBrief,
  checklist,
  onChangeChecklist,
}: BriefEditorProps) {
  const [copied, setCopied] = useState(false);
  const [newItemLabel, setNewItemLabel] = useState('');

  const handleFieldChange = (key: keyof EditableBrief, value: string) => {
    onChangeBrief({ ...brief, [key]: value });
  };

  const handleCopyBrief = async () => {
    const text = formatBriefForCopy(brief, checklist);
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

  const handleToggleChecklist = (id: string) => {
    onChangeChecklist(
      checklist.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      )
    );
  };

  const handleEditChecklistLabel = (id: string, label: string) => {
    onChangeChecklist(
      checklist.map((item) => (item.id === id ? { ...item, label } : item))
    );
  };

  const handleRemoveChecklist = (id: string) => {
    onChangeChecklist(checklist.filter((item) => item.id !== id));
  };

  const handleAddChecklistItem = (event: React.FormEvent) => {
    event.preventDefault();
    const label = newItemLabel.trim();
    if (!label) return;
    onChangeChecklist([
      ...checklist,
      {
        id: `custom-${Date.now()}`,
        label,
        checked: false,
        sourceQuote: null,
      },
    ]);
    setNewItemLabel('');
  };

  const tbcCount = BRIEF_FIELD_LABELS.filter(
    (f) => f.key !== 'openNotes' && brief[f.key].trim().toLowerCase() === 'to be confirmed'
  ).length;

  return (
    <section
      aria-label="Editable draft brief"
      className="soft-card fade-in rounded-2xl p-5 sm:p-7"
    >
      <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Draft brief
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Built from <strong className="font-semibold text-[#166534]">CONFIRMED</strong> points only.{' '}
            {tbcCount === 0
              ? 'All fields are confirmed.'
              : `${tbcCount} field${tbcCount === 1 ? '' : 's'} say “To be confirmed”.`}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyBrief}
          className="btn-gradient inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 py-2.5 text-sm font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e2a72] focus-visible:ring-offset-2"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Copied brief</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" aria-hidden="true" />
              <span>Copy brief</span>
            </>
          )}
        </button>
      </div>

      {/* Editable fields */}
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {BRIEF_FIELD_LABELS.map((field) => {
          const value = brief[field.key];
          const isTbc = value.trim().toLowerCase() === 'to be confirmed';

          return (
            <div
              key={field.key}
              className={field.key === 'openNotes' ? 'md:col-span-2' : ''}
            >
              <div className="mb-1.5 flex items-baseline justify-between gap-2">
                <label
                  htmlFor={`brief-${field.key}`}
                  className="text-xs font-semibold text-slate-700"
                >
                  {field.label}
                </label>
                {isTbc && (
                  <span className="text-[11px] font-semibold text-[#92400e]">
                    Needs answer
                  </span>
                )}
              </div>
              <textarea
                id={`brief-${field.key}`}
                rows={field.rows}
                value={value}
                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                placeholder={field.placeholder}
                className={`w-full resize-y rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]/40 ${
                  isTbc
                    ? 'border-[#fcd34d] bg-[#fffbeb] text-[#92400e]'
                    : 'border-slate-200 bg-slate-50/70 text-slate-900 focus:bg-white'
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Editable Deliverables Checklist */}
      <div className="mt-8 border-t border-slate-100 pt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-slate-900">
            Deliverables checklist
          </h3>
          <span className="text-xs font-medium tabular-nums text-slate-500">
            {checklist.filter((c) => c.checked).length} of {checklist.length} done
          </span>
        </div>

        {checklist.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">
            No confirmed deliverables yet. Add one below once the client confirms it.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {checklist.map((item, idx) => (
              <li key={item.id} className="flex items-center gap-3 py-2.5">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => handleToggleChecklist(item.id)}
                  aria-label={`Mark deliverable ${idx + 1} complete`}
                  className="h-5 w-5 shrink-0 accent-[#0f766e]"
                />
                <input
                  type="text"
                  value={item.label}
                  onChange={(e) => handleEditChecklistLabel(item.id, e.target.value)}
                  aria-label={`Edit deliverable ${idx + 1}`}
                  className={`flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-sm focus:border-[#0f766e]/40 focus:bg-slate-50 focus:outline-none ${
                    item.checked ? 'text-slate-400 line-through' : 'text-slate-900'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => handleRemoveChecklist(item.id)}
                  aria-label={`Remove deliverable "${item.label}"`}
                  className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-[#fef2f2] hover:text-[#991b1b] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleAddChecklistItem} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="add-deliverable-input" className="sr-only">
            Add deliverable
          </label>
          <input
            id="add-deliverable-input"
            type="text"
            value={newItemLabel}
            onChange={(e) => setNewItemLabel(e.target.value)}
            placeholder="Add a deliverable item…"
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f766e] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]/40"
          />
          <button
            type="submit"
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0f766e] transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add item</span>
          </button>
        </form>
      </div>
    </section>
  );
}
