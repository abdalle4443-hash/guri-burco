import { Link } from 'react-router-dom';
import { BedDouble, MapPin, ShowerHead, Ruler } from 'lucide-react';
import { CATEGORY_LABEL } from '../lib/constants';
import { formatListingPrice, formatSize } from '../lib/format';
import type { Listing } from '../lib/types';
import { PropertyImage } from './PropertyImage';
import { FavoriteButton } from './FavoriteButton';
import { VerifiedListingTag } from './StatusBadges';
import { Pill } from './ui';

export function PropertyCard({ listing, index = 0 }: { listing: Listing; index?: number }) {
  const cover = listing.photos[0]?.url;
  const isRent = listing.listingType === 'rent';
  return (
    <article
      className="group fade-in relative flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-white shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-lift"
      style={{ animationDelay: `${Math.min(index, 8) * 40}ms` }}
    >
      <Link to={`/hanti/${listing.id}`} className="relative block aspect-[4/3] overflow-hidden" aria-label={`Fur: ${listing.title}`}>
        <PropertyImage
          src={cover}
          alt={listing.title}
          className="h-full w-full"
          imgClassName="transition duration-700 group-hover:scale-[1.04]"
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/35 to-transparent" aria-hidden />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {listing.isVerifiedListing ? <VerifiedListingTag /> : null}
        </div>
        <div className="absolute bottom-3 left-3">
          <Pill tone={isRent ? 'brand' : 'gold'} className="bg-white/95 shadow-sm">
            <span className={`mr-0.5 size-1.5 rounded-full ${isRent ? 'bg-brand-600' : 'bg-gold'}`} />
            {isRent ? 'Kiro' : 'Iib'} · {CATEGORY_LABEL[listing.category]}
          </Pill>
        </div>
      </Link>
      <FavoriteButton listingId={listing.id} className="absolute right-3 top-3" />

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="min-w-0">
          <Link to={`/hanti/${listing.id}`} className="block">
            <h3 className="line-clamp-1 text-[15px] font-semibold leading-snug transition group-hover:text-brand-700">{listing.title}</h3>
          </Link>
          <p className="mt-1 flex items-center gap-1 text-[13px] text-muted">
            <MapPin className="size-3.5 shrink-0 text-brand-500" aria-hidden />
            <span className="truncate">
              {listing.neighborhood}, {listing.cityName}
            </span>
          </p>
        </div>

        <ul className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-ink/80" aria-label="Faahfaahinta">
          {listing.category !== 'land' && listing.bedrooms > 0 ? (
            <li className="flex items-center gap-1.5"><BedDouble className="size-4 text-muted" aria-hidden />{listing.bedrooms}</li>
          ) : null}
          {listing.category !== 'land' && listing.bathrooms > 0 ? (
            <li className="flex items-center gap-1.5"><ShowerHead className="size-4 text-muted" aria-hidden />{listing.bathrooms}</li>
          ) : null}
          <li className="flex items-center gap-1.5"><Ruler className="size-4 text-muted" aria-hidden />{formatSize(listing.sizeM2)}</li>
        </ul>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3">
          <div className="min-w-0">
            <p className="truncate text-lg font-bold leading-tight text-brand-700">{formatListingPrice(listing)}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11.5px] font-medium text-brand-700">
              <span className="size-1.5 rounded-full bg-brand-500" />
              Diyaar u ah
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
