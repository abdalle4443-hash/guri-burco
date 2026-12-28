import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, BedDouble, CalendarCheck, Car, Check, ExternalLink, Flag, MapPin, MessageCircle, MessageSquareOff, Ruler, Share2, ShowerHead, X,
} from 'lucide-react';
import { getListing } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { AMENITIES, CATEGORY_LABEL } from '../lib/constants';
import { formatListingPrice, formatSize, initials } from '../lib/format';
import { whatsappLink, listingWhatsappMessage } from '../lib/whatsapp';
import { ACTIVE_CITY } from '../lib/config';
import type { Listing } from '../lib/types';
import { Gallery } from '../components/Gallery';
import { MapView } from '../components/MapView';
import { AppointmentForm } from '../components/AppointmentForm';
import { ReportModal } from '../components/ReportModal';
import { FavoriteButton } from '../components/FavoriteButton';
import { ModerationPill, VerifiedAgentBadge, VerifiedListingTag } from '../components/StatusBadges';
import { Button, EmptyState, LinkButton, Pill, Skeleton, Stars } from '../components/ui';
import { usePublicListings } from '../hooks/useListings';
import { cn } from '../utils/cn';
import { PropertyImage } from '../components/PropertyImage';

export default function DetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { profile, loading: authLoading } = useAuth();
  const toast = useToast();
  const [listing, setListing] = useState<Listing | null | undefined>(undefined);
  const [reportOpen, setReportOpen] = useState(false);
  const { listings: publicListings } = usePublicListings();

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    setListing(undefined);
    getListing(id, profile)
      .then((l) => !cancelled && setListing(l))
      .catch(() => !cancelled && setListing(null));
    return () => {
      cancelled = true;
    };
  }, [id, profile, authLoading]);

  const agentCount = useMemo(() => {
    if (!listing?.agent || !publicListings) return null;
    const a = listing.agent;
    return publicListings.filter((l) => (a.id ? l.agent?.id === a.id : !l.agent?.id && l.agent?.name === a.name)).length;
  }, [listing, publicListings]);

  if (listing === undefined) return <DetailSkeleton />;

  if (listing === null) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={MessageSquareOff}
          title="Hantidan lama heli karo"
          description="Waxay bixi kartaa in la tirtiray, la kireeyay ama la iibiyay, ama aanay weli la ansixin."
          action={<LinkButton to="/guryaha" variant="primary" icon={ArrowLeft}>Dib u noqo Guryaha</LinkButton>}
        />
      </div>
    );
  }

  const isRent = listing.listingType === 'rent';
  const isLand = listing.category === 'land';
  const isOwnerView = !!profile && (profile.role === 'admin' || listing.agent?.id === profile.id);
  const waUrl = whatsappLink(listing.agent?.whatsapp, listingWhatsappMessage(listing.title, listing.neighborhood, listing.id));
  const mapCenter: [number, number] = [listing.latitude, listing.longitude];

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}#/hanti/${listing.id}`;
    try {
      if (navigator.share) await navigator.share({ title: listing.title, text: `${listing.title} — ${formatListingPrice(listing)}`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.show('Linkiga waa la koobiyay', 'success');
      }
    } catch {
      /* user cancelled share */
    }
  };

  const scrollToForm = () => document.getElementById('ballan')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="pb-6">
      {/* ------------------------------------------------ top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between gap-3 bg-surface/90 px-4 py-3 backdrop-blur-xl md:static md:bg-transparent md:px-8 md:pt-6 md:backdrop-blur-none">
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/guryaha'))}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-3.5 text-sm font-semibold shadow-card ring-1 ring-black/5 transition hover:ring-brand-200"
        >
          <ArrowLeft className="size-4" aria-hidden /> Dib u noqo
        </button>
        <div className="flex items-center gap-2">
          <button type="button" onClick={share} aria-label="Wadaag" className="grid size-10 place-items-center rounded-full bg-white shadow-card ring-1 ring-black/5 hover:ring-brand-200">
            <Share2 className="size-[18px]" />
          </button>
          <FavoriteButton listingId={listing.id} />
        </div>
      </div>

      {/* ------------------------------------------------ gallery */}
      <div className="md:mx-auto md:mt-2 md:max-w-7xl md:px-8">
        <Gallery photos={listing.photos} title={listing.title} />
      </div>

      {listing.moderationStatus !== 'approved' && isOwnerView ? (
        <div className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gold-soft px-4 py-3 ring-1 ring-[#f1dfb5] md:mx-auto md:max-w-7xl md:px-5">
          <p className="text-sm font-medium text-gold-deep">Hantidan ma muuqato dadweynaha ilaa la ansixiyo.</p>
          <ModerationPill status={listing.moderationStatus} />
        </div>
      ) : null}

      <div className="mx-auto grid max-w-7xl gap-8 px-4 pt-6 md:px-8 md:pt-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
        {/* ------------------------------------------------ main column */}
        <div className="min-w-0 space-y-8">
          <section>
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone={isRent ? 'brand' : 'gold'}>{isRent ? 'Kiro' : 'Iib'}</Pill>
              <Pill tone="gray">{CATEGORY_LABEL[listing.category]}</Pill>
              {listing.isVerifiedListing ? <VerifiedListingTag /> : null}
            </div>
            <h1 className="mt-3 text-2xl font-bold leading-tight md:text-[34px] md:leading-[1.15]">{listing.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
              <span className="flex items-center gap-1.5"><MapPin className="size-4 text-brand-500" aria-hidden />{listing.neighborhood}, {listing.cityName}</span>
              <span className="flex items-center gap-1.5 font-medium text-brand-700"><span className="size-1.5 rounded-full bg-brand-500" />Diyaar u ah</span>
            </p>
            <p className="mt-4 inline-flex items-baseline gap-1.5 rounded-2xl bg-brand-50 px-4 py-2.5 ring-1 ring-brand-100">
              <span className="text-3xl font-bold text-brand-700 md:text-4xl">{formatListingPrice(listing).split(' / ')[0]}</span>
              {isRent ? <span className="text-sm font-semibold text-brand-700/80">/ bil</span> : null}
            </p>
            {isRent ? <p className="mt-1.5 text-xs text-muted">Bixii kasta</p> : null}
          </section>

          {/* specs */}
          <section aria-label="Faahfaahinta">
            <div className={cn('grid gap-3', isLand ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4')}>
              {!isLand ? <Spec icon={BedDouble} label="Qolal" value={String(listing.bedrooms)} /> : null}
              {!isLand ? <Spec icon={ShowerHead} label="Musqul" value={String(listing.bathrooms)} /> : null}
              <Spec icon={Ruler} label="Baaxad" value={formatSize(listing.sizeM2)} />
              <Spec icon={Car} label="Baarkin" value={listing.parkingInfo || 'Ma jiro'} small />
            </div>
          </section>

          {/* description */}
          <section>
            <h2 className="mb-3 text-lg font-bold">Sharaxaadda</h2>
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-ink/80">{listing.description || 'Sharaxaad lama bixin.'}</p>
          </section>

          {/* amenities */}
          <section>
            <h2 className="mb-3 text-lg font-bold">Adeegyada</h2>
            <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {AMENITIES.map((a) => {
                const has = listing.amenities.includes(a.key);
                return (
                  <li
                    key={a.key}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl border px-3.5 py-3 text-sm font-medium transition',
                      has ? 'border-brand-100 bg-white text-ink shadow-card' : 'border-dashed border-line bg-transparent text-muted/70',
                    )}
                  >
                    <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', has ? 'bg-brand-50 text-brand-600' : 'bg-black/[0.03] text-muted/60')}>
                      <a.icon className="size-[18px]" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{a.label}</span>
                    {has ? <Check className="size-4 shrink-0 text-brand-600" aria-label="Waa jirta" /> : <X className="size-3.5 shrink-0 text-muted/50" aria-label="Ma jirto" />}
                  </li>
                );
              })}
            </ul>
          </section>

          {/* location */}
          <section>
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Goobta</h2>
                <p className="text-sm text-muted">{listing.neighborhood}, {listing.cityName}, {ACTIVE_CITY.region}</p>
              </div>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${listing.latitude},${listing.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white shadow-[0_8px_20px_-10px_rgba(11,107,79,0.8)] transition hover:bg-brand-700"
              >
                <ExternalLink className="size-4" aria-hidden /> Jidka tus
              </a>
            </div>
            <div className="relative h-64 overflow-hidden rounded-3xl ring-1 ring-line md:h-80">
              <MapView
                className="h-full w-full"
                listings={[listing]}
                selectedId={listing.id}
                clustered={false}
                initialCenter={mapCenter}
                initialZoom={16}
              />
            </div>
            <p className="mt-2 text-xs text-muted">Goobta waxaa qori kara wakiilka. Jidka tus wuxuu furaa Google Maps.</p>
          </section>

          {/* agent (mobile position — desktop shows it in the sidebar) */}
          <div className="lg:hidden">
            <AgentCard listing={listing} agentCount={agentCount} waUrl={waUrl} onAppoint={scrollToForm} />
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-line pt-5 text-sm">
            <p className="text-muted">Hanti ma khaldan tahay ama khalad ayay ku jiraan macluumaadka?</p>
            <Button variant="ghost" size="sm" icon={Flag} onClick={() => setReportOpen(true)}>
              Ka warbixi
            </Button>
          </div>
        </div>

        {/* ------------------------------------------------ sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
          <div className="hidden lg:block">
            <div className="card p-5">
              <p className="text-sm text-muted">{isRent ? 'Kirada bishiiba' : 'Qiimaha'}</p>
              <p className="mt-1 text-3xl font-bold text-brand-700">{formatListingPrice(listing)}</p>
              <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-xl bg-surface px-3 py-2.5">
                  <p className="text-xs text-muted">Nooca</p>
                  <p className="font-semibold">{isRent ? 'Kiro' : 'Iib'}</p>
                </div>
                <div className="rounded-xl bg-surface px-3 py-2.5">
                  <p className="text-xs text-muted">Xaafadda</p>
                  <p className="truncate font-semibold">{listing.neighborhood.replace('Xaafadda ', '').replace('Dhinaca ', '')}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-col gap-2.5">
                <WhatsAppButton url={waUrl} />
                <Button variant="outline" icon={CalendarCheck} full onClick={scrollToForm}>
                  Ballan qabso
                </Button>
              </div>
            </div>
          </div>

          <div className="hidden lg:block">
            <AgentCard listing={listing} agentCount={agentCount} waUrl={waUrl} onAppoint={scrollToForm} compact />
          </div>

          <div id="ballan" className="scroll-mt-24 card p-5 md:p-6">
            <div className="mb-4">
              <h2 className="flex items-center gap-2 text-lg font-bold"><CalendarCheck className="size-5 text-brand-600" aria-hidden /> Ballan qabso</h2>
              <p className="mt-1 text-sm text-muted">Codso in aad aragto hantida. Wakiilka ayaa kugu soo xiriiri doona.</p>
            </div>
            {listing.moderationStatus === 'approved' && listing.availabilityStatus === 'available' ? (
              <AppointmentForm listing={listing} />
            ) : (
              <p className="rounded-xl bg-surface p-4 text-sm text-muted">Ballan lama qabsan karo hantidan hadda.</p>
            )}
          </div>
        </aside>
      </div>

      {/* ------------------------------------------------ fixed mobile actions */}
      <div className="fixed inset-x-0 bottom-0 z-[1100] border-t border-line bg-white/95 px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 shadow-nav backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-md gap-3">
          <WhatsAppButton url={waUrl} className="flex-1" compact />
          <Button className="flex-1" icon={CalendarCheck} onClick={scrollToForm}>
            Ballan qabso
          </Button>
        </div>
      </div>

      <ReportModal listingId={listing.id} open={reportOpen} onClose={() => setReportOpen(false)} />
    </div>
  );
}

function Spec({ icon: Icon, label, value, small }: { icon: typeof BedDouble; label: string; value: string; small?: boolean }) {
  return (
    <div className="card flex flex-col items-center gap-2 p-4 text-center">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 w-full">
        <p className="text-xs text-muted">{label}</p>
        <p className={cn('truncate font-semibold', small ? 'text-[13px] leading-snug' : 'text-base')}>{value}</p>
      </div>
    </div>
  );
}

function WhatsAppButton({ url, className, compact }: { url: string | null; className?: string; compact?: boolean }) {
  const base = cn(
    'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98]',
    compact ? 'h-12 whitespace-nowrap px-3 text-[13.5px]' : 'h-11 text-sm',
  );
  if (!url) {
    return (
      <button type="button" disabled className={cn(base, 'bg-black/[0.05] text-muted', className)} title="Lambarka WhatsApp ma jiro">
        <MessageCircle className="size-[18px]" aria-hidden /> La xiriir WhatsApp
      </button>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        base,
        compact
          ? 'border-0 bg-[#25D366] text-white shadow-[0_10px_24px_-12px_rgba(37,211,102,0.9)] hover:bg-[#1fbd59]'
          : 'border border-[#25D366]/40 bg-[#25D366]/10 text-[#128C4B] hover:bg-[#25D366]/18',
        className,
      )}
    >
      <MessageCircle className="size-[18px]" aria-hidden /> La xiriir WhatsApp
    </a>
  );
}

function AgentCard({
  listing,
  agentCount,
  waUrl,
  onAppoint,
  compact,
}: {
  listing: Listing;
  agentCount: number | null;
  waUrl: string | null;
  onAppoint: () => void;
  compact?: boolean;
}) {
  const agent = listing.agent;
  const name = agent?.name ?? 'Wakiil';
  return (
    <div className="card p-5">
      <p className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-muted">Wakiilka</p>
      <div className="flex items-center gap-3.5">
        {agent?.avatarUrl ? (
          <PropertyImage src={agent.avatarUrl} alt={name} className="size-14 shrink-0 rounded-2xl" />
        ) : (
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-lg font-bold text-white">
            {initials(name)}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate font-semibold">{name}</p>
          <VerifiedAgentBadge verified={!!agent?.verified} />
          {!agent?.verified ? <p className="text-xs text-muted">Wakiil aan weli la xaqiijin</p> : null}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-xl bg-surface px-2 py-3">
          <div className="flex justify-center"><Stars value={agent?.rating ?? null} /></div>
          <p className="mt-1 text-[11px] text-muted">Qiimaynta</p>
        </div>
        <div className="rounded-xl bg-surface px-2 py-3">
          <p className="text-sm font-bold">{agentCount ?? '—'}</p>
          <p className="mt-1 text-[11px] text-muted">Guryaha la daabacay</p>
        </div>
      </div>
      {!waUrl ? (
        <p className="mt-3 text-xs leading-relaxed text-muted">Wakiilku weli lambar WhatsApp ah ma gelin. Ballan qabso si uu kuugu soo xiriiro.</p>
      ) : null}
      {compact ? null : (
        <div className="mt-4 flex gap-2.5">
          <WhatsAppButton url={waUrl} className="flex-1" />
          <Button variant="outline" icon={CalendarCheck} onClick={onAppoint} className="flex-1">
            Ballan
          </Button>
        </div>
      )}
      {compact ? (
        <div className="mt-4">
          <WhatsAppButton url={waUrl} className="w-full" />
        </div>
      ) : null}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
      <Skeleton className="aspect-[4/3] w-full rounded-none md:aspect-[21/9] md:rounded-3xl" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-28 w-full" />
        </div>
        <Skeleton className="h-80 w-full" />
      </div>
    </div>
  );
}

