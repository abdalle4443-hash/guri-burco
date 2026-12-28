import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { Button } from './ui';
import { LogoMark } from './Logo';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'guri-install-dismissed-v1';

/** Install card for Android (native prompt) and iOS (Share → Add to Home Screen). */
export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIos, setShowIos] = useState(false);
  const [hidden, setHidden] = useState(() => localStorage.getItem(DISMISS_KEY) === '1');

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone;
    if (standalone) {
      setHidden(true);
      return;
    }
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (isIos) setShowIos(true);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setHidden(true);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (hidden || (!deferred && !showIos)) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, '1');
    setHidden(true);
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === 'accepted') setHidden(true);
    setDeferred(null);
  };

  return (
    <div className="fade-in fixed inset-x-3 bottom-[calc(80px+env(safe-area-inset-bottom))] z-[1250] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-line bg-white p-3 pr-2 shadow-lift md:bottom-6 md:left-auto md:right-6 md:mx-0">
      <LogoMark className="size-11 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">Ku rakib GURI telefoonkaaga</p>
        {deferred ? (
          <p className="text-xs text-muted">Hel khariidadda iyo ballamaha si degdeg ah.</p>
        ) : (
          <p className="flex items-center gap-1 text-xs text-muted">
            Riix <Share className="inline size-3.5" aria-hidden /> kadib <b className="font-semibold text-ink">Add to Home Screen</b> (Ku dar shaashadda)
          </p>
        )}
      </div>
      {deferred ? (
        <Button size="sm" icon={Download} onClick={install}>
          Rakib
        </Button>
      ) : null}
      <button type="button" onClick={dismiss} aria-label="Xir" className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-black/[0.04]">
        <X className="size-4" />
      </button>
    </div>
  );
}
