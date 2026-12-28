import { useEffect, useState } from 'react';
import { ERROR_EVENT, type LastError } from '../lib/errorLog';

/** Small dismissible Somali card when an uncaught error happens — never blank. */
export function ErrorBanner() {
  const [error, setError] = useState<LastError | null>(null);

  useEffect(() => {
    const onError = (e: Event) => setError((e as CustomEvent<LastError>).detail);
    window.addEventListener(ERROR_EVENT, onError);
    return () => window.removeEventListener(ERROR_EVENT, onError);
  }, []);

  if (!error) return null;
  return (
    <div
      role="alert"
      className="fixed inset-x-4 bottom-24 z-[1400] mx-auto max-w-md rounded-2xl bg-red-700 p-4 text-white shadow-xl md:bottom-6"
    >
      <p className="text-sm font-semibold">Wax baa khaldamay — xogtaadu ma lumin.</p>
      <p className="mt-1 break-words text-xs opacity-90">{error.message}</p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-xl bg-white px-3 py-2 text-xs font-semibold text-red-700"
        >
          Dib u fur app-ka
        </button>
        <button
          type="button"
          onClick={() => setError(null)}
          className="rounded-xl bg-white/20 px-3 py-2 text-xs font-semibold"
        >
          Xir
        </button>
      </div>
    </div>
  );
}
