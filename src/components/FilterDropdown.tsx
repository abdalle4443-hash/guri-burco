import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../utils/cn';

export interface FilterOption<T extends string> {
  value: T;
  label: string;
  group?: string;
}

/** Compact chip with a popover list of choices. Closes on outside click or Esc. */
export function FilterDropdown<T extends string>({
  label,
  value,
  options,
  onChange,
  activeLabel,
  align = 'left',
  widthClass = 'w-64',
}: {
  label: string;
  value: T;
  options: FilterOption<T>[];
  onChange: (v: T) => void;
  activeLabel?: string | null;
  align?: 'left' | 'right';
  widthClass?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const active = options.find((o) => o.value === value);
  const isActive = active !== undefined && options[0]?.value !== value;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // group rendering
  const groups: { name: string | null; items: FilterOption<T>[] }[] = [];
  options.forEach((o) => {
    const name = o.group ?? null;
    const g = groups.find((x) => x.name === name);
    if (g) g.items.push(o);
    else groups.push({ name, items: [o] });
  });

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          'inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-medium transition',
          isActive || open
            ? 'border-brand-600 bg-brand-50 text-brand-700'
            : 'border-line bg-white text-ink hover:border-brand-200',
        )}
      >
        <span className="text-muted/90">{label}</span>
        <span className="font-semibold">{activeLabel ?? active?.label}</span>
        <ChevronDown className={cn('size-4 transition', open && 'rotate-180')} aria-hidden />
      </button>
      {open ? (
        <div
          role="listbox"
          className={cn(
            'fade-in absolute top-[calc(100%+8px)] z-30 max-h-80 overflow-y-auto rounded-2xl border border-line bg-white p-2 shadow-lift',
            align === 'right' ? 'right-0' : 'left-0',
            widthClass,
          )}
        >
          {groups.map((g) => (
            <div key={g.name ?? 'root'} className="mb-1 last:mb-0">
              {g.name ? <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-muted">{g.name}</p> : null}
              {g.items.map((o) => {
                const selected = o.value === value;
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange(o.value);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition',
                      selected ? 'bg-brand-50 font-semibold text-brand-700' : 'text-ink hover:bg-black/[0.03]',
                    )}
                  >
                    <span>{o.label}</span>
                    {selected ? <Check className="size-4 text-brand-600" aria-hidden /> : null}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Pill-style single choice group used inside sheets. */
export function OptionPills<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: FilterOption<T>[];
  value: T;
  onChange: (v: T) => void;
  label: ReactNode;
}) {
  return (
    <div>
      <p className="mb-2.5 text-sm font-semibold">{label}</p>
      <div role="radiogroup" className="flex flex-wrap gap-2">
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(o.value)}
              className={cn(
                'rounded-full border px-3.5 py-2 text-[13px] font-medium transition',
                selected ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white text-ink hover:border-brand-200',
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Segmented control (Dhammaan / Kiro / Iib). */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('inline-flex h-10 items-center rounded-full bg-black/[0.04] p-1', className)}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={cn(
              'h-8 rounded-full px-3.5 text-[13px] font-semibold transition',
              selected ? 'bg-white text-brand-700 shadow-sm' : 'text-muted hover:text-ink',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
