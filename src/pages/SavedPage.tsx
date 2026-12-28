import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Heart, RotateCcw } from 'lucide-react';
import { PropertyCard } from '../components/PropertyCard';
import { EmptyState, Button, Skeleton, LinkButton } from '../components/ui';
import { usePublicListings } from '../hooks/useListings';
import { useFavorites } from '../lib/favorites';

export default function SavedPage() {
  const { listings, error, reload } = usePublicListings();
  const { ids, ready } = useFavorites();

  const saved = useMemo(
    () => (listings ? listings.filter((l) => ids.has(l.id)) : []),
    [listings, ids],
  );

  // Saved ids that are no longer public (rented, sold, removed) are hidden automatically.
  const hiddenCount = listings ? Math.max(0, ids.size - saved.length) : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-5 md:px-8 md:pt-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">Liistaadaada</p>
          <h1 className="mt-1 text-[28px] font-bold leading-tight md:text-4xl">Kaydsan</h1>
          <p className="mt-1.5 text-sm text-muted">
            {listings && ready ? (
              <><span className="font-semibold text-ink">{saved.length}</span> hanti oo aad kaydisay</>
            ) : (
              <span className="skeleton inline-block h-4 w-44 align-middle" />
            )}
          </p>
        </div>
        <LinkButton to="/guryaha" variant="outline" size="sm">Sii raadi guryo</LinkButton>
      </header>

      {hiddenCount > 0 ? (
        <p className="mt-4 rounded-2xl bg-gold-soft/70 px-4 py-3 text-sm text-gold-deep ring-1 ring-[#f1dfb5]">
          {hiddenCount} hanti oo kaydsan ayaa hadda aan la heli karin (waa la kireeyay, la iibiyay, ama waa la tirtiray).
        </p>
      ) : null}

      <section className="mt-7">
        {error ? (
          <EmptyState icon={Heart} title="Xogta lama soo rari karo" description={error} action={<Button variant="outline" icon={RotateCcw} onClick={reload}>Isku day mar kale</Button>} />
        ) : !listings || !ready ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-white">
                <Skeleton className="aspect-[4/3] w-full rounded-none" />
                <div className="space-y-3 p-4"><Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-1/2" /></div>
              </div>
            ))}
          </div>
        ) : saved.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Wali wax kaydsan ma jiraan"
            description="Riix calaamadda qalbiga ee hanti kasta si aad ugu kaydsato halkan. Kaydintu waxay ku kaydsan tahay browser-kaaga."
            action={<Link to="/guryaha" className="inline-flex h-11 items-center rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700">Eeg guryaha</Link>}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {saved.map((l, i) => (
              <PropertyCard key={l.id} listing={l} index={i} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
