/** App version shown in Akoon so screenshots prove which APK is running. */
export const APP_VERSION = '1.0.8';

export interface LastError {
  message: string;
  stack?: string;
  time: string;
  version: string;
}

const KEY = 'guri-last-error';
export const ERROR_EVENT = 'guri-error';

export function readLastError(): LastError | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as LastError) : null;
  } catch {
    return null;
  }
}

export function recordError(message: string, stack?: string) {
  const entry: LastError = {
    message: String(message || 'Khalad aan la garanayn').slice(0, 300),
    stack: stack ? String(stack).slice(0, 500) : undefined,
    time: new Date().toISOString(),
    version: APP_VERSION,
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(entry));
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new CustomEvent<LastError>(ERROR_EVENT, { detail: entry }));
}

/** Capture uncaught errors so a failure is diagnosable, never a silent blank. */
export function installGlobalErrorCapture() {
  window.addEventListener('error', (e) => {
    // "Script error." is the masked cross-origin message; prefer the real one.
    const real = e.error?.message && e.error.message !== 'Script error.' ? e.error.message : e.message;
    recordError(real || 'Khalad', e.error?.stack);
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason as { message?: string; stack?: string } | undefined;
    recordError(r?.message || String(e.reason), r?.stack);
  });
}
