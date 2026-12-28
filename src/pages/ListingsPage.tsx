import { useMemo } from 'react';
import { Search, X, SearchX, RotateCcw, Building2 } from 'lucide-react';
import { PropertyCard } from '../components/PropertyCard';
import { FilterDropdown, Segmented, type FilterOption } from '../components/FilterDropdown';
import { EmptyState, Button, Skeleton } from '../components/ui';
import { usePublicListings } from '../hooks/useListings';
import { useFilters } from '../hooks/useFilters';
import { useFavorites } from '../lib/favorites';
import { applyFilters, PRICE_BANDS, SORT_OPTIONS, type Filters, type SortKey } from '../lib/filters';
import { NEIGHBORHOODS } from '../lib/constants';
import { CATEGORY_LABEL, CATEGORY_ORDER } from '../lib/constants';
import { cn } from '../utils/cn';

const BED_OPTIONS: FilterOption<string>[] = [
  { value: 'all', label: 'Dhammaan' },
  { value: '1', label: '1+ qol' },
  { value: '2', label: '2+ qol' },
  { value: '3', label: '3+ qol' },
  { value: '4', label: '4+ qol' },
];

const PRICE_OPTIONS: FilterOption<string>[] = [
  { value: 'all', label: 'Dhammaan' },
  ...PRICE_BANDS.map((b) => ({ value: b.id, label: b.label, group: b.group === 'rent' ? 'Kiro' : 'Iib' })),
];

const TYPE_OPTIONS: FilterOption<string>[] = [
  { value: 'all', label: 'Dhammaan' },
  ...CATEGORY_ORDER.map((c) => ({ value: c, label: CATEGORY_LABEL[c] })),
];

export default function ListingsPage() {
  const { listings, error, reload } = usePublicListings();
  const { filters, setFilters, reset } = useFilters();
  const { ids: favIds } = useFavorites();

  const results = useMemo(() => (listings ? applyFilters(listings, filters, favIds) : []), [listings, filters, favIds]);
  const total = listings?.length ?? 0;
  const hasFilters = filters.type !== 'all' || filters.category !== 'all' || filters.area !== 'all' || filters.price !== 'all' || filters.beds !== 'all' || filters.q !== '';

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-5 md:px-8 md:pt-10">
      {/* ------------------------------------------------ header */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">Burco · Togdheer</p>
          <h1 className="mt-1 text-[28px] font-bold leading-tight md:text-4xl">Guryaha</h1>
          <p className="mt-1.5 text-sm text-muted">
            {listings ? (
              <>
                <span className="font-semibold text-ink">{results.length}</span> hanti oo diyaar ah
                {results.length !== total ? <span> · {total} wadar ah</span> : null}
              </>
            ) : (
              <span className="skeleton inline-block h-4 w-40 align-middle" />
            )}
          </p>
        </div>
      </header>

      {/* ------------------------------------------------ search */}
      <div className="relative mt-6">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" aria-hidden />
        <input
          type="search"
          value={filters.q}
          onChange={(e) => setFilters({ q: e.target.value })}
          placeholder="Raadi xaafad ama guri..."
          aria-label="Raadi xaafad ama guri"
          className="h-13 w-full rounded-2xl border border-line bg-white py-3.5 pl-11 pr-11 text-[15px] shadow-card outline-none transition placeholder:text-muted/80 focus:border-brand-600 focus:ring-4 focus:ring-brand-600/10 [&::-webkit-search-cancel-button]:appearance-none"
        />
        {filters.q ? (
          <button
            type="button"
            onClick={() => setFilters({ q: '' })}
            aria-label="Nadiifi raadinta"
            className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-black/[0.05] hover:text-ink"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </div>

      {/* ------------------------------------------------ filters */}
      <div className="scrollbar-none -mx-4 mt-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        <Segmented<Filters['type']>
          label="Kiro ama Iib"
          value={filters.type}
          onChange={(v) => setFilters({ type: v })}
          options={[
            { value: 'all', label: 'Dhammaan' },
            { value: 'rent', label: 'Kiro' },
            { value: 'sale', label: 'Iib' },
          ]}
          className="shrink-0"
        />
        <FilterDropdown label="Xaafadda" value={filters.area} options={[{ value: 'all', label: 'Dhammaan' }, ...NEIGHBORHOODS.map((n) => ({ value: n, label: n }))]} onChange={(v) => setFilters({ area: v })} widthClass="w-60" />
        <FilterDropdown label="Qiimaha" value={filters.price} options={PRICE_OPTIONS} onChange={(v) => setFilters({ price: v })} widthClass="w-72" />
        <FilterDropdown label="Qolalka" value={filters.beds} options={BED_OPTIONS} onChange={(v) => setFilters({ beds: v })} widthClass="w-44" />
        <FilterDropdown<string> label="Nooca hantida" value={filters.category} options={TYPE_OPTIONS} onChange={(v) => setFilters({ category: v as Filters['category'] })} widthClass="w-48" />
        <FilterDropdown<SortKey>
          label="Kala sooc"
          value={filters.sort}
          options={SORT_OPTIONS}
          onChange={(v) => setFilters({ sort: v })}
          align="right"
          widthClass="w-60"
        />
        {hasFilters ? (
          <button
            type="button"
            onClick={() => reset()}
            className={cn('inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-brand-700 hover:bg-brand-50')}
          >
            <RotateCcw className="size-3.5" aria-hidden /> Nadiifi
          </button>
        ) : null}
      </div>

      {/* ------------------------------------------------ grid */}
      <section aria-live="polite" className="mt-7">
        {error ? (
          <EmptyState
            icon={SearchX}
            title="Xogta lama soo rari karo"
            description={error}
            action={<Button variant="outline" icon={RotateCcw} onClick={reload}>Isku day mar kale</Button>}
          />
        ) : !listings ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-white p-0">
                <Skeleton className="aspect-[4/3] w-full rounded-none" />
                <div className="space-y-3 p-4">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-2/3" />
                  <div className="flex justify-between pt-2">
                    <Skeleton className="h-6 w-24" />
                    <Skeleton className="h-6 w-20" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : results.length === 0 ? (
          <EmptyState
            icon={filters.saved ? Building2 : SearchX}
            title={total === 0 ? 'Weli guri lama soo gelin — Burco' : 'Hanti lama helin'}
            description={
              total === 0
                ? 'Hanti cusub marka wakiil soo geliyo oo maamulku ansixiyo, halkan ayay ka muuqan doontaa. Fadlan dib u soo eeg mar kale.'
                : 'Isku day inaad beddesho raadinta ama shaandheeyaha. Hantida kireysan ama la iibiyay ma muuqato.'
            }
            action={hasFilters ? <Button variant="outline" icon={RotateCcw} onClick={() => reset()}>Nadiifi dhammaan</Button> : null}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((l, i) => (
              <PropertyCard key={l.id} listing={l} index={i} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
