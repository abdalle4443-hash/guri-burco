import { Component, type ReactNode } from 'react';
import { CircleAlert, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
  /** Somali label for what crashed, e.g. "Foomka". */
  label?: string;
}

interface State {
  crashed: boolean;
}

/**
 * A render crash must never leave a blank white screen. Shows a Somali
 * recovery card with retry (re-render) and full reload options.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { crashed: false };

  static getDerivedStateFromError(): State {
    return { crashed: true };
  }

  componentDidCatch(error: Error) {
    // Keep a trace in the console for debugging; user sees the card below.
    console.error('[GURI] ErrorBoundary:', error);
  }

  render() {
    if (!this.state.crashed) return this.props.children;
    return (
      <div className="mx-auto max-w-md px-4 py-14 text-center" role="alert">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-red-50 text-red-600 ring-1 ring-red-100">
          <CircleAlert className="size-7" aria-hidden />
        </span>
        <h2 className="mt-4 text-lg font-bold">{this.props.label ?? 'Boggan'} wuu istaagay</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Khalad ayaa dhacay. Xogta aad qortay foomka waa la keydiyay haddii ay jirto — dib u fur oo sii wad.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => this.setState({ crashed: false })}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line bg-white px-5 text-sm font-semibold text-ink"
          >
            <RefreshCw className="size-4" aria-hidden />
            Isku day mar kale
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white"
          >
            Dib u fur app-ka
          </button>
        </div>
      </div>
    );
  }
}
