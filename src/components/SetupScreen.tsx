import { DatabaseZap } from 'lucide-react';
import { LogoMark } from './Logo';

/**
 * Shown when VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are missing.
 * GURI has no fallback data: without Supabase there is nothing real to show.
 */
export function SetupScreen() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface px-4 py-10">
      <section className="card w-full max-w-md p-6 md:p-8" aria-label="Supabase lama xirin">
        <div className="flex items-center gap-3">
          <LogoMark className="size-11" />
          <div>
            <p className="font-extrabold tracking-[0.14em] text-brand-700">GURI</p>
            <p className="text-xs text-muted">Guryaha Iyo Dhulka · Burco</p>
          </div>
        </div>

        <span className="mt-6 grid size-12 place-items-center rounded-2xl bg-gold-soft text-gold-deep">
          <DatabaseZap className="size-6" aria-hidden />
        </span>
        <h1 className="mt-4 text-xl font-bold">Supabase lama xirin</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          App-kan wuxuu u baahan yahay database-ka Supabase si guryaha, akoonada iyo ballamaha dhabta ah loo
          muujiyo. Fadlan marka hore ku xidh, kadibna dib u fur bogga.
        </p>

        <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink/85">
          <li>Samee mashruuc Supabase ah oo la yidhaahdo <code className="rounded bg-black/[0.05] px-1.5 py-0.5 text-[13px] font-semibold">guri-burco</code>.</li>
          <li>SQL Editor-ka ku orod faylka <code className="rounded bg-black/[0.05] px-1.5 py-0.5 text-[13px] font-semibold">supabase/setup.sql</code>.</li>
          <li>
            Project URL-ka iyo anon (publishable) key-ga geli faylka{' '}
            <code className="rounded bg-black/[0.05] px-1.5 py-0.5 text-[13px] font-semibold">.env.local</code>:
          </li>
        </ol>

        <pre className="mt-3 overflow-x-auto rounded-xl bg-ink p-3.5 text-[12.5px] leading-relaxed text-white">
{`VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-ANON-PUBLIC-KEY`}
        </pre>

        <p className="mt-4 text-xs leading-relaxed text-muted">
          Tallaabooyinka oo dhan waxay ku qoran yihiin README.md. Furaha sirta ah (service_role) waligaa ha gelin
          app-kan.
        </p>
      </section>
    </div>
  );
}
