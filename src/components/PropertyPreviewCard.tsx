import { X, MapPin, BedDouble, ShowerHead, Ruler } from 'lucide-react';
import { LinkButton } from './ui';
import { PropertyImage } from './PropertyImage';
import { FavoriteButton } from './FavoriteButton';
import { formatListingPrice, formatSize } from '../lib/format';
import { CATEGORY_LABEL } from '../lib/constants';
import type { Listing } from '../lib/types';

/** Bottom card shown when a price marker is tapped on the map. */
export function PropertyPreviewCard({ listing, onClose }: { listing: Listing; onClose: () => void }) {
  const cover = listing.photos[0]?.url;
  return (
    <article className="sheet-up pointer-events-auto relative flex w-full gap-3 rounded-[1.5rem] border border-white/70 bg-white/95 p-3 shadow-lift backdrop-blur-xl md:gap-4 md:p-4">
      <button
        type="button"
        onClick={onClose}
        aria-label="Xir kaarka"
        className="absolute right-2.5 top-2.5 z-10 grid size-8 place-items-center rounded-full bg-white/90 text-muted shadow-sm ring-1 ring-black/5 hover:text-ink"
      >
        <X className="size-4" />
      </button>
      <PropertyImage src={cover} alt={listing.title} className="aspect-square w-28 shrink-0 rounded-2xl md:w-40" />
      <div className="flex min-w-0 flex-1 flex-col pr-6">
        <div className="mb-1 flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
            {listing.listingType === 'rent' ? 'Kiro' : 'Iib'} · {CATEGORY_LABEL[listing.category]}
          </span>
        </div>
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug">{listing.title}</h3>
        <p className="mt-1 flex items-center gap-1 text-xs text-muted">
          <MapPin className="size-3.5 shrink-0 text-brand-500" aria-hidden />
          <span className="truncate">{listing.neighborhood}, {listing.cityName}</span>
        </p>
        <p className="mt-1.5 text-base font-bold text-brand-700">{formatListingPrice(listing)}</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-ink/75">
          {listing.bedrooms > 0 ? <li className="flex items-center gap-1"><BedDouble className="size-3.5 text-muted" aria-hidden />{listing.bedrooms} qol</li> : null}
          {listing.bathrooms > 0 ? <li className="flex items-center gap-1"><ShowerHead className="size-3.5 text-muted" aria-hidden />{listing.bathrooms} musqul</li> : null}
          <li className="flex items-center gap-1"><Ruler className="size-3.5 text-muted" aria-hidden />{formatSize(listing.sizeM2)}</li>
        </ul>
        <div className="mt-auto flex items-center gap-2 pt-2.5">
          <LinkButton to={`/hanti/${listing.id}`} size="sm" className="flex-1 md:flex-none md:px-5">
            Eeg faahfaahinta
          </LinkButton>
          <FavoriteButton listingId={listing.id} size="sm" className="ring-1 ring-line" />
        </div>
      </div>
    </article>
  );
}
