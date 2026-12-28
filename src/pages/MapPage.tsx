import { getPosition } from '../lib/location';
import { useMemo, useRef, useState } from 'react';
import { Heart, Layers, LocateFixed, Minus, Plus, PlusCircle, SlidersHorizontal, SearchX, LoaderCircle, RotateCcw } from 'lucide-react';
import { MapView, type MapHandle, type MapLayer } from '../components/MapView';
import { PropertyPreviewCard } from '../components/PropertyPreviewCard';
import { LocationSelector } from '../components/LocationSelector';
import { NotificationsMenu } from '../components/NotificationsMenu';
import { FilterSheet } from '../components/FilterSheet';
import { Segmented } from '../components/FilterDropdown';
import { Logo } from '../components/Logo';
import { Button, EmptyState, LinkButton } from '../components/ui';
import { useAuth } from '../lib/auth';
import { usePublicListings } from '../hooks/useListings';
import { useFilters } from '../hooks/useFilters';
import { useFavorites } from '../lib/favorites';
import { applyFilters, countActiveFilters, type Filters } from '../lib/filters';
import { CATEGORY_LABEL, CATEGORY_ORDER } from '../lib/constants';
import { ACTIVE_CITY } from '../lib/config';
import { useToast } from '../lib/toast';
import { cn } from '../utils/cn';

export default function MapPage() {
  const { listings, error, reload } = usePublicListings();
  const { filters, setFilters, reset } = useFilters();
  const { ids: favIds } = useFavorites();
  const toast = useToast();
  const { profile } = useAuth();
  const isStaff = !!profile && !profile.isSuspended && (profile.role === 'agent' || profile.role === 'admin');
  const mapRef = useRef<MapHandle | null>(null);
  const [layer, setLayer] = useState<MapLayer>('street');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [userLoc, setUserLoc] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);

  const visible = useMemo(() => (listings ? applyFilters(listings, filters, favIds) : []), [listings, filters, favIds]);
  const selected = visible.find((l) => l.id === selectedId) ?? null;
  const activeCount = countActiveFilters(filters);

  const locate = () => {
    if (!('geolocation' in navigator)) {
      toast.show('App-kaagu ma taageero goobta.', 'error');
      return;
    }
    setLocating(true);
    getPosition(
      (p) => {
        const next: [number, number] = [p.coords.latitude, p.coords.longitude];
        setLocating(false);
        setUserLoc(next);
        mapRef.current?.flyTo(next[0], next[1], 16);
        if (next[0] < 8 || next[0] > 11 || next[1] < 44 || next[1] > 47) {
          toast.show('Waad ku jirtaa meel ka baxsan Burco. Map-ka waxaa lagu soo celiyay Burco.', 'default');
          mapRef.current?.flyTo(ACTIVE_CITY.center[0], ACTIVE_CITY.center[1], 14);
        }
      },
      () => {
        setLocating(false);
        toast.show('Goobtaada lama heli karo. Oggolow goobta (Location) app-ka GURI.', 'error');
      },
    );
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      <MapView
        ref={mapRef}
        className="absolute inset-0"
        listings={visible}
        selectedId={selectedId}
        onSelect={setSelectedId}
        layer={layer}
        userLocation={userLoc}
        initialZoom={14}
      />

      {/* ------------------------------------------------ top overlay */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[400] p-3 md:p-5">
        <div className="pointer-events-auto mx-auto flex max-w-3xl flex-col gap-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 rounded-full bg-white/95 py-1.5 pl-2 pr-1.5 shadow-[0_8px_24px_-12px_rgba(20,30,25,0.45)] ring-1 ring-black/5 backdrop-blur md:bg-transparent md:p-0 md:shadow-none md:ring-0">
              <span className="md:hidden">
                <Logo compact />
              </span>
              <LocationSelector />
            </div>
            <div className="md:hidden">
              <NotificationsMenu />
            </div>
          </div>

          <div className="rounded-[1.4rem] border border-white/70 bg-white/95 p-2.5 shadow-[0_18px_40px_-20px_rgba(20,30,25,0.45)] ring-1 ring-black/5 backdrop-blur-xl">
            <div className="flex items-center gap-2">
              <Segmented<Filters['type']>
                label="Nooca hantida"
                value={filters.type}
                onChange={(v) => setFilters({ type: v })}
                className="min-w-0 flex-1 md:flex-none"
                options={[
                  { value: 'all', label: 'Dhammaan' },
                  { value: 'rent', label: 'Kiro' },
                  { value: 'sale', label: 'Iib' },
                ]}
              />
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                className={cn(
                  'relative ml-auto flex h-10 shrink-0 items-center gap-2 rounded-full border px-3 text-[13px] font-semibold transition md:px-3.5',
                  activeCount > 0 ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white text-ink hover:border-brand-200',
                )}
                aria-label="Shaandheeyaha"
              >
                <SlidersHorizontal className="size-4" aria-hidden />
                <span className="hidden md:inline">Shaandheeyaha</span>
                {activeCount > 0 ? (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white px-1 text-[11px] font-bold text-brand-700">{activeCount}</span>
                ) : null}
              </button>
            </div>
            <div className="scrollbar-none -mx-0.5 mt-2.5 flex gap-1.5 overflow-x-auto px-0.5 pb-0.5">
              {[{ key: 'all', label: 'Dhammaan' }, ...CATEGORY_ORDER.map((c) => ({ key: c, label: CATEGORY_LABEL[c] }))].map((c) => {
                const on = filters.category === c.key;
                return (
                  <button
                    key={c.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setFilters({ category: c.key as typeof filters.category })}
                    className={cn(
                      'h-8 shrink-0 rounded-full px-3.5 text-[12.5px] font-medium transition',
                      on ? 'bg-ink text-white' : 'bg-black/[0.04] text-ink/80 hover:bg-black/[0.07]',
                    )}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>
          {listings ? (
            <p className="w-fit rounded-full bg-ink/80 px-3 py-1 text-[11.5px] font-medium text-white shadow-sm backdrop-blur">
              {visible.length} hanti oo la heli karo · Burco
            </p>
          ) : null}
        </div>
      </div>

      {/* ------------------------------------------------ map controls */}
      {/* Map controls: a column at the right; on mobile with an open card they become a row just above it. */}
      <div
        className={cn(
          'pointer-events-none absolute right-3 z-[400] flex gap-2 md:right-5 md:top-1/2 md:bottom-auto md:-translate-y-1/2 md:flex-col',
          selected
            ? 'bottom-[312px] flex-row'
            : visible.length === 0
              ? 'top-[40%] -translate-y-1/2 flex-col md:top-1/2'
              : 'top-1/2 -translate-y-1/2 flex-col',
        )}
      >
        <MapButton label={layer === 'street' ? 'Muuji dhulka sawirka (satellite)' : 'Muuji khariidadda caadiga ah'} onClick={() => setLayer((l) => (l === 'street' ? 'satellite' : 'street'))} active={layer === 'satellite'}>
          <Layers className="size-[18px]" />
        </MapButton>
        <MapButton label="Goobtayda" onClick={locate} active={!!userLoc}>
          {locating ? <LoaderCircle className="size-[18px] animate-spin" /> : <LocateFixed className="size-[18px]" />}
        </MapButton>
        <MapButton label={filters.saved ? 'Muuji dhammaan' : 'Kaydsan kaliya'} onClick={() => setFilters({ saved: !filters.saved })} active={filters.saved} badge={favIds.size || undefined}>
          <Heart className={cn('size-[18px]', filters.saved && 'fill-current')} />
        </MapButton>
        <div className={cn('pointer-events-auto flex-col overflow-hidden rounded-2xl bg-white shadow-[0_10px_24px_-12px_rgba(20,30,25,0.5)] ring-1 ring-black/5', selected ? 'max-md:hidden flex' : 'flex')}>
          <button type="button" onClick={() => mapRef.current?.zoomIn()} aria-label="Kor u qaad" className="grid size-11 place-items-center text-ink hover:bg-black/[0.04]">
            <Plus className="size-[18px]" />
          </button>
          <span className="h-px bg-line" />
          <button type="button" onClick={() => mapRef.current?.zoomOut()} aria-label="Hoos u dhig" className="grid size-11 place-items-center text-ink hover:bg-black/[0.04]">
            <Minus className="size-[18px]" />
          </button>
        </div>
      </div>

      {/* ------------------------------------------------ states + bottom card */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-[450] flex justify-center px-3 md:bottom-6 md:px-6">
        {!listings && !error ? (
          <div className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-white/95 px-4 py-3 text-sm font-medium shadow-lift backdrop-blur">
            <LoaderCircle className="size-4 animate-spin text-brand-600" aria-hidden /> Khariidadda waa la soo rarayaa…
          </div>
        ) : error ? (
          <div className="pointer-events-auto flex w-full max-w-md flex-col items-center gap-3 rounded-2xl bg-white p-5 text-center shadow-lift">
            <p className="text-sm font-medium text-red-600">{error}</p>
            <Button size="sm" variant="outline" onClick={reload} icon={RotateCcw}>Isku day mar kale</Button>
          </div>
        ) : selected ? (
          <div className="pointer-events-auto w-full max-w-xl">
            <PropertyPreviewCard listing={selected} onClose={() => setSelectedId(null)} />
          </div>
        ) : visible.length === 0 ? (
          <div className="pointer-events-auto w-full max-w-md">
            <EmptyState
              icon={SearchX}
              title={listings && listings.length === 0 ? 'Weli guri lama soo gelin — Burco' : 'Hanti lama helin'}
              description={
                listings && listings.length === 0
                  ? 'Hanti cusub marka wakiil soo geliyo oo maamulku ansixiyo, halkan khariidadda ayay ka muuqan doontaa.'
                  : 'Isku day inaad beddesho shaandheeyaha ama raadi xaafad kale.'
              }
              action={
                isStaff ? (
                  <LinkButton to="/maamul?tab=soo-geli" icon={PlusCircle} size="lg" className="h-12 rounded-2xl px-7">
                    Guri soo geli
                  </LinkButton>
                ) : listings && listings.length === 0 ? null : (
                  <Button variant="outline" size="sm" onClick={() => { reset(); setSelectedId(null); }} icon={RotateCcw}>
                    Nadiifi shaandheeyaha
                  </Button>
                )
              }
              className="border-white/60 bg-white/95 py-8 shadow-lift backdrop-blur"
            />
          </div>
        ) : null}
      </div>

      <FilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        filters={filters}
        setFilters={setFilters}
        resultCount={visible.length}
        onReset={() => reset()}
      />
    </div>
  );
}

function MapButton({
  children,
  label,
  onClick,
  active,
  badge,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
  badge?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={cn(
        'pointer-events-auto relative grid size-11 place-items-center rounded-full shadow-[0_10px_24px_-12px_rgba(20,30,25,0.5)] ring-1 ring-black/5 transition hover:scale-105 active:scale-95',
        active ? 'bg-brand-600 text-white' : 'bg-white text-ink',
      )}
    >
      {children}
      {badge ? (
        <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink ring-2 ring-white">
          {badge}
        </span>
      ) : null}
    </button>
  );
}
