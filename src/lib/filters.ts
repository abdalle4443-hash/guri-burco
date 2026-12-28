import type { Category, Listing, ListingType } from './types';

export type SortKey = 'new' | 'price-asc' | 'price-desc' | 'size';

export interface Filters {
  q: string;
  type: 'all' | ListingType;
  category: 'all' | Category;
  area: 'all' | string;
  price: 'all' | string; // band id, e.g. "r1" or "s0"
  beds: 'all' | string; // minimum bedrooms as string
  sort: SortKey;
  saved: boolean;
}

export const DEFAULT_FILTERS: Filters = {
  q: '',
  type: 'all',
  category: 'all',
  area: 'all',
  price: 'all',
  beds: 'all',
  sort: 'new',
  saved: false,
};

export interface PriceBand {
  id: string;
  group: ListingType;
  label: string;
  min: number;
  max: number;
}

export const PRICE_BANDS: PriceBand[] = [
  { id: 'r0', group: 'rent', label: 'Ka hooseeya $300 / bil', min: 0, max: 300 },
  { id: 'r1', group: 'rent', label: '$300 – $600 / bil', min: 300, max: 600 },
  { id: 'r2', group: 'rent', label: 'Ka sareeya $600 / bil', min: 600, max: Infinity },
  { id: 's0', group: 'sale', label: 'Ka hooseeya $15,000', min: 0, max: 15000 },
  { id: 's1', group: 'sale', label: '$15,000 – $40,000', min: 15000, max: 40000 },
  { id: 's2', group: 'sale', label: 'Ka sareeya $40,000', min: 40000, max: Infinity },
];

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'new', label: 'Ugu cusub' },
  { value: 'price-asc', label: 'Qiimaha: hoose → sare' },
  { value: 'price-desc', label: 'Qiimaha: sare → hoose' },
  { value: 'size', label: 'Baaxadda ugu weyn' },
];

export function applyFilters(
  listings: Listing[],
  f: Filters,
  favoriteIds?: Set<string>,
): Listing[] {
  const q = f.q.trim().toLowerCase();
  const band = PRICE_BANDS.find((b) => b.id === f.price);
  const minBeds = f.beds === 'all' ? 0 : Number(f.beds);

  const out = listings.filter((l) => {
    if (f.type !== 'all' && l.listingType !== f.type) return false;
    if (f.category !== 'all' && l.category !== f.category) return false;
    if (f.area !== 'all' && l.neighborhood !== f.area) return false;
    if (band && (l.listingType !== band.group || l.price < band.min || l.price >= band.max)) return false;
    if (l.bedrooms < minBeds) return false;
    if (f.saved && favoriteIds && !favoriteIds.has(l.id)) return false;
    if (q) {
      const hay = `${l.title} ${l.neighborhood} ${l.cityName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...out];
  switch (f.sort) {
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'size':
      sorted.sort((a, b) => b.sizeM2 - a.sizeM2);
      break;
    default:
      sorted.sort((a, b) => (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt));
  }
  return sorted;
}

export function filtersFromParams(params: URLSearchParams): Filters {
  const get = (k: string) => params.get(k);
  return {
    q: get('q') ?? '',
    type: (get('type') as Filters['type']) || 'all',
    category: (get('cat') as Filters['category']) || 'all',
    area: get('area') || 'all',
    price: get('price') || 'all',
    beds: get('beds') || 'all',
    sort: (get('sort') as SortKey) || 'new',
    saved: get('saved') === '1',
  };
}

export function filtersToParams(f: Filters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set('q', f.q);
  if (f.type !== 'all') p.set('type', f.type);
  if (f.category !== 'all') p.set('cat', f.category);
  if (f.area !== 'all') p.set('area', f.area);
  if (f.price !== 'all') p.set('price', f.price);
  if (f.beds !== 'all') p.set('beds', f.beds);
  if (f.sort !== 'new') p.set('sort', f.sort);
  if (f.saved) p.set('saved', '1');
  return p;
}

export function countActiveFilters(f: Filters): number {
  return (['type', 'category', 'area', 'price', 'beds'] as const).filter((k) => f[k] !== 'all').length + (f.saved ? 1 : 0);
}
