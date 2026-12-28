import { forwardRef, useEffect, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { LoaderCircle, Star, X, type LucideIcon } from 'lucide-react';
import { cn } from '../utils/cn';

// ------------------------------------------------------------------ Button
type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'gold';
type Size = 'sm' | 'md' | 'lg';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand-600 text-white shadow-[0_8px_20px_-10px_rgba(11,107,79,0.8)] hover:bg-brand-700',
  secondary: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
  outline: 'border border-line bg-white text-ink hover:border-brand-200 hover:bg-brand-50/60 hover:text-brand-700',
  ghost: 'text-ink hover:bg-black/[0.04]',
  danger: 'bg-red-50 text-red-700 hover:bg-red-100',
  gold: 'bg-gold text-ink hover:bg-[#c9952f]',
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[13px]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-[15px]',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  full?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading, icon: Icon, iconRight: IconR, full, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition duration-200 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100',
        VARIANTS[variant],
        SIZES[size],
        full && 'w-full',
        className,
      )}
      {...rest}
    >
      {loading ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : Icon ? <Icon className="size-[18px]" aria-hidden /> : null}
      {children}
      {IconR && !loading ? <IconR className="size-[18px]" aria-hidden /> : null}
    </button>
  );
});

export function LinkButton({
  to,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  full,
  className,
  children,
}: {
  to: string;
  variant?: Variant;
  size?: Size;
  icon?: LucideIcon;
  full?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition duration-200 active:scale-[0.98]',
        VARIANTS[variant],
        SIZES[size],
        full && 'w-full',
        className,
      )}
    >
      {Icon ? <Icon className="size-[18px]" aria-hidden /> : null}
      {children}
    </Link>
  );
}

// ------------------------------------------------------------------ Field
export function Field({
  label,
  hint,
  error,
  children,
  htmlFor,
  className,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  children: ReactNode;
  htmlFor?: string;
  className?: string;
}) {
  return (
    <div className={cn('min-w-0', className)}>
      <label htmlFor={htmlFor} className="label">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  return <input ref={ref} className={cn('input', className)} {...props} />;
});

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn('input h-auto min-h-[104px] resize-y py-3 leading-relaxed', className)} {...props} />;
}

export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn('input appearance-none bg-[length:16px] bg-[right_12px_center] bg-no-repeat pr-10', className)} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%23777F7B' stroke-width='2' viewBox='0 0 24 24'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }} {...props}>
      {children}
    </select>
  );
}

// ------------------------------------------------------------------ Badges
type Tone = 'brand' | 'gold' | 'gray' | 'red' | 'amber' | 'blue' | 'dark';
const TONES: Record<Tone, string> = {
  brand: 'bg-brand-50 text-brand-700 ring-brand-100',
  gold: 'bg-gold-soft text-gold-deep ring-[#f1dfb5]',
  gray: 'bg-black/[0.04] text-muted ring-black/[0.04]',
  red: 'bg-red-50 text-red-700 ring-red-100',
  amber: 'bg-amber-50 text-amber-700 ring-amber-100',
  blue: 'bg-sky-50 text-sky-700 ring-sky-100',
  dark: 'bg-ink/85 text-white ring-white/10',
};

export function Pill({ tone = 'gray', children, icon: Icon, className }: { tone?: Tone; children: ReactNode; icon?: LucideIcon; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold ring-1 ring-inset', TONES[tone], className)}>
      {Icon ? <Icon className="size-3.5" aria-hidden /> : null}
      {children}
    </span>
  );
}

export function Stars({ value, count }: { value: number | null; count?: number }) {
  if (value === null) return <span className="text-xs font-medium text-muted">Cusub</span>;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink">
      <Star className="size-3.5 fill-gold text-gold" aria-hidden />
      {value.toFixed(1)}
      {count !== undefined ? <span className="font-normal text-muted">({count})</span> : null}
    </span>
  );
}

// ------------------------------------------------------------------ Skeleton / Empty
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-xl', className)} aria-hidden />;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-white/70 px-6 py-14 text-center', className)}>
      <div className="relative mb-5">
        <div className="absolute inset-0 -m-2 rounded-full bg-brand-100/60 blur-md" aria-hidden />
        <div className="relative grid size-16 place-items-center rounded-2xl bg-gradient-to-b from-brand-50 to-white ring-1 ring-brand-100">
          <Icon className="size-7 text-brand-600" aria-hidden />
        </div>
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      {description ? <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

// ------------------------------------------------------------------ Modal / sheet
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = 'md',
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  footer?: ReactNode;
}) {
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  const width = { sm: 'md:max-w-md', md: 'md:max-w-lg', lg: 'md:max-w-2xl', xl: 'md:max-w-4xl' }[size];

  return createPortal(
    <div className="fixed inset-0 z-[1400] flex items-end justify-center md:items-center md:p-6">
      <button type="button" aria-label="Xir" onClick={onClose} className="fade-in absolute inset-0 bg-ink/45 backdrop-blur-[2px]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          'sheet-up relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-white shadow-lift md:max-h-[88vh] md:rounded-3xl',
          width,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 pb-4 pt-5 md:px-6">
          <div>
            <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
            {description ? <p className="mt-0.5 text-sm text-muted">{description}</p> : null}
          </div>
          <button type="button" onClick={onClose} className="grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-black/[0.05] hover:text-ink" aria-label="Xir">
            <X className="size-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 md:px-6">{children}</div>
        {footer ? <div className="border-t border-line bg-white px-5 py-4 md:px-6">{footer}</div> : null}
        <div className="h-[env(safe-area-inset-bottom)]" />
      </div>
    </div>,
    document.body,
  );
}

// ------------------------------------------------------------------ Section header
export function SectionTitle({ title, action, eyebrow }: { title: string; action?: ReactNode; eyebrow?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        {eyebrow ? <p className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-brand-600">{eyebrow}</p> : null}
        <h2 className="text-xl font-bold md:text-2xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function IconButton({
  label,
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn('grid size-10 shrink-0 place-items-center rounded-full text-ink transition hover:bg-black/[0.05] active:scale-95', className)}
      {...props}
    >
      {children}
    </button>
  );
}
