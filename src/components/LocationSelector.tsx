import { useState } from 'react';
import { Check, ChevronDown, MapPin } from 'lucide-react';
import { ACTIVE_CITY } from '../lib/config';
import { Modal } from './ui';
import { cn } from '../utils/cn';

/**
 * City picker. Tapping the pill opens a bottom sheet (same modal system as
 * the filter sheet, above the map and bottom nav) so nothing overlaps it.
 * GURI currently serves Burco only; more cities are added in the database.
 */
export function LocationSelector({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Magaalada: ${ACTIVE_CITY.name}. Taabo si aad u doorato magaalada`}
        className="inline-flex h-10 min-h-[40px] items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-semibold text-ink shadow-[0_4px_14px_-8px_rgba(20,30,25,0.45)] ring-1 ring-black/5 transition hover:ring-brand-200 active:scale-[0.98]"
      >
        <MapPin className="size-4 text-brand-600" aria-hidden />
        {ACTIVE_CITY.name}
        <ChevronDown className="size-3.5 text-muted" aria-hidden />
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Dooro magaalada"
        description="Magaalada aad hantida ka raadinayso dooro"
        size="sm"
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-pressed="true"
          className="flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl bg-brand-50 px-4 py-3 text-left ring-2 ring-brand-600 transition active:scale-[0.99]"
        >
          <span className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-600 text-white">
              <MapPin className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block text-base font-semibold text-brand-700">
                {ACTIVE_CITY.name} — {ACTIVE_CITY.region}
              </span>
              <span className="block text-sm text-muted">{ACTIVE_CITY.country}</span>
            </span>
          </span>
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-600 text-white" aria-label="La doortay">
            <Check className="size-4" strokeWidth={3} aria-hidden />
          </span>
        </button>
        <p className="mt-4 rounded-2xl bg-black/[0.03] px-4 py-3 text-sm leading-relaxed text-muted">
          GURI waxay hadda ka shaqeysaa <strong className="font-semibold text-ink">Burco oo kaliya</strong>. Magaalooyin kale
          gadaal ayaa lagu soo dari doonaa.
        </p>
      </Modal>
    </div>
  );
}
