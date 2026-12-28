import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react';

type Tone = 'default' | 'success' | 'error';
interface ToastItem {
  id: number;
  message: string;
  tone: Tone;
}

const ToastContext = createContext<{ show: (message: string, tone?: Tone) => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setItems((xs) => xs.filter((x) => x.id !== id)), []);

  const show = useCallback(
    (message: string, tone: Tone = 'default') => {
      const id = nextId.current++;
      setItems((xs) => [...xs.slice(-2), { id, message, tone }]);
      window.setTimeout(() => dismiss(id), tone === 'error' ? 5200 : 3200);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ show }), [show]);

  // On the map route the bottom card (empty state / listing preview) is tall,
  // so lift toasts above it instead of covering its button.
  const hash = typeof window !== 'undefined' ? window.location.hash : '';
  const onMap = hash === '' || hash === '#/' || hash.startsWith('#/?');

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-0 z-[1300] flex flex-col items-center gap-2 px-4 md:bottom-8 ${
          onMap
            ? 'bottom-[calc(208px+env(safe-area-inset-bottom))]'
            : 'bottom-[calc(96px+env(safe-area-inset-bottom))]'
        }`}
      >
        {items.map((t) => {
          const Icon = t.tone === 'success' ? CheckCircle2 : t.tone === 'error' ? CircleAlert : Info;
          return (
            <div
              key={t.id}
              role="status"
              className="toast-in pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sm text-white shadow-lift"
            >
              <Icon
                className={`size-5 shrink-0 ${t.tone === 'success' ? 'text-emerald-300' : t.tone === 'error' ? 'text-amber-300' : 'text-gold'}`}
                aria-hidden
              />
              <span className="flex-1 leading-snug">{t.message}</span>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="grid size-7 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                aria-label="Xir fariinta"
              >
                <X className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
