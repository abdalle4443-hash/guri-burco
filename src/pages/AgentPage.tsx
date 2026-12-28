import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Building2, CalendarDays, CheckCircle2, KeyRound, Lock, MapPin, Pencil, Phone, PlusCircle, ShieldCheck, Sparkles, Trash2, Clock,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { deleteListing, listAppointments, listManageableListings, setAvailability } from '../lib/api';
import { CATEGORY_LABEL, APPOINTMENT_STATUS_LABEL } from '../lib/constants';
import { formatDateSo, formatListingPrice, friendlyError } from '../lib/format';
import type { Appointment, AvailabilityStatus, Listing, Profile } from '../lib/types';
import { ListingForm } from '../components/ListingForm';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { AppointmentPill, AvailabilityPill, ModerationPill } from '../components/StatusBadges';
import { PropertyImage } from '../components/PropertyImage';
import { Button, EmptyState, LinkButton, Pill, Skeleton } from '../components/ui';
import { Segmented } from '../components/FilterDropdown';
import { cn } from '../utils/cn';
import { LogoMark } from '../components/Logo';
import { NotificationsMenu } from '../components/NotificationsMenu';
import { initials } from '../lib/format';

type Tab = 'soo-geli' | 'guryaha' | 'sugaya' | 'daabacay' | 'kireeyay' | 'iibiyay' | 'ballamaha';
const LISTING_TABS: Tab[] = ['guryaha', 'sugaya', 'daabacay', 'kireeyay', 'iibiyay'];

export default function AgentPage() {
  const { profile, loading } = useAuth();

  if (loading) {
    return <div className="mx-auto max-w-6xl space-y-4 px-4 py-10 md:px-8"><Skeleton className="h-10 w-72" /><Skeleton className="h-32 w-full" /></div>;
  }

  if (!profile) {
    return (
      <Gate icon={Lock} title="Gal akoonkaaga" description="Dashboard-ka wakiilka waa u furan yahay kaliya akoonada wakiilka.">
        <LinkButton to="/akoon" icon={KeyRound}>Gal akoonkaaga</LinkButton>
      </Gate>
    );
  }

  if (profile.isSuspended) {
    return (
      <Gate icon={Lock} title="Akoonkaagu waa la joojiyay" description="Fadlan la xiriir maamulka GURI si aad u hesho dib u furid.">
        <LinkButton to="/akoon" variant="outline">Akoonka</LinkButton>
      </Gate>
    );
  }

  if (profile.role === 'user') return <RequestAgent profile={profile} />;

  return <AgentDashboard profile={profile} />;
}

function Gate({ icon: Icon, title, description, children }: { icon: typeof Lock; title: string; description: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 md:py-24">
      <EmptyState icon={Icon} title={title} description={description} action={children} />
    </div>
  );
}

function RequestAgent({ profile }: { profile: Profile }) {
  const { requestAgentStatus } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      await requestAgentStatus();
      toast.show('Codsigaaga waa la diray. Admin ayaa eegi doona.', 'success');
    } catch (e) {
      toast.show(friendlyError(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mx-auto max-w-xl px-4 py-16 md:py-24">
      <EmptyState
        icon={ShieldCheck}
        title="Maamulka wakiilka"
        description={
          profile.agentRequested
            ? 'Codsigaaga wuu sugayaa. Marka admin-ku ansixiyo, halkan ayaad ka dhigi kartaa hanti.'
            : 'Si aad hanti ugu daabacdo GURI, marka hore codso inaad noqoto wakiil. Admin ayaa xaqiijin doona.'
        }
        action={
          profile.agentRequested ? (
            <span className="inline-flex items-center gap-2 rounded-full bg-gold-soft px-4 py-2 text-sm font-semibold text-gold-deep"><Clock className="size-4" /> Sugaya</span>
          ) : (
            <Button loading={busy} onClick={send} icon={ShieldCheck}>Codso inaad noqoto wakiil</Button>
          )
        }
      />
    </div>
  );
}

function AgentDashboard({ profile }: { profile: Profile }) {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'soo-geli';
  const setTab = (t: Tab) => setParams({ tab: t }, { replace: true });

  const [listings, setListings] = useState<Listing[] | null>(null);
  const [appts, setAppts] = useState<Appointment[] | null>(null);
  const [editing, setEditing] = useState<Listing | null>(null);
  const [toDelete, setToDelete] = useState<Listing | null>(null);
  const [deleting, setDeleting] = useState(false);

  const reload = useCallback(async () => {
    try {
      const [ls, as] = await Promise.all([listManageableListings(profile), listAppointments(profile)]);
      setListings(ls);
      setAppts(as);
    } catch (e) {
      toast.show(friendlyError(e), 'error');
      setListings((cur) => cur ?? []);
      setAppts((cur) => cur ?? []);
    }
  }, [profile, toast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const stats = useMemo(() => {
    const ls = listings ?? [];
    return {
      pending: ls.filter((l) => l.moderationStatus === 'pending').length,
      published: ls.filter((l) => l.moderationStatus === 'approved' && l.availabilityStatus === 'available').length,
      rented: ls.filter((l) => l.availabilityStatus === 'rented').length,
      sold: ls.filter((l) => l.availabilityStatus === 'sold').length,
      appts: (appts ?? []).length,
    };
  }, [listings, appts]);

  const shown = useMemo(() => {
    const ls = listings ?? [];
    switch (tab) {
      case 'sugaya': return ls.filter((l) => l.moderationStatus === 'pending');
      case 'daabacay': return ls.filter((l) => l.moderationStatus === 'approved' && l.availabilityStatus === 'available');
      case 'kireeyay': return ls.filter((l) => l.availabilityStatus === 'rented');
      case 'iibiyay': return ls.filter((l) => l.availabilityStatus === 'sold');
      default: return ls;
    }
  }, [listings, tab]);

  const changeAvailability = async (l: Listing, status: AvailabilityStatus) => {
    try {
      await setAvailability(l.id, status);
      toast.show(
        status === 'available'
          ? 'Hantida waa la soo celiyay (diyaar).'
          : status === 'rented'
            ? 'Waa la calaamadiyay "La kireeyay". Hantida ma muuqato dadweynaha.'
            : 'Waa la calaamadiyay "La iibiyay". Hantida ma muuqato dadweynaha.',
        'success',
      );
      await reload();
    } catch (e) {
      toast.show(friendlyError(e), 'error');
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteListing(toDelete.id);
      toast.show('Hantida waa la tirtiray.', 'success');
      setToDelete(null);
      await reload();
    } catch (e) {
      toast.show(friendlyError(e), 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-4 pb-10 pt-5 md:px-8 md:pt-10">
      {/* ------------------------------------------------ hero band (reference 4) */}
      <div className="-mx-4 rounded-b-[2rem] bg-brand-600 px-5 pb-5 pt-4 text-white md:mx-0 md:rounded-3xl md:px-8 md:pt-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <LogoMark className="size-11" />
            <div className="leading-none">
              <p className="text-xl font-extrabold tracking-[0.14em]">GURI</p>
              <p className="mt-1 flex items-center gap-1 text-[11.5px] text-white/85">
                <MapPin className="size-3" aria-hidden />Burco • Soomaaliya
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <NotificationsMenu />
            <span className="grid size-10 place-items-center rounded-full bg-white/20 text-sm font-bold ring-2 ring-white/40" aria-label="Akoonkaaga">
              {initials(profile.fullName || profile.email)}
            </span>
          </div>
        </div>
      </div>

      <header className="px-1">
        <h1 className="mt-1 text-[28px] font-bold leading-tight md:text-4xl">
          <span className="text-brand-700">GURI</span> <span className="text-muted">—</span> Maamulka
        </h1>
        <p className="mt-1 text-sm text-muted">Ku dar guri cusub oo sugaya xaqiijin</p>
        <p className="mt-2 flex items-center gap-2 text-xs text-muted">
          {profile.fullName || profile.email}
          {profile.isVerified ? <span className="inline-flex items-center gap-1 font-semibold text-brand-600"><ShieldCheck className="size-3.5" aria-hidden />La xaqiijiyay</span> : null}
        </p>
      </header>

      {/* ------------------------------------------------ stats */}
      <section aria-label="Tirinta" className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard icon={Clock} label="Sugaya xaqiijin" value={stats.pending} tone="amber" loading={!listings} onClick={() => setTab('sugaya')} />
        <StatCard icon={CheckCircle2} label="La daabacay" value={stats.published} tone="brand" loading={!listings} onClick={() => setTab('daabacay')} />
        <StatCard icon={KeyRound} label="La kireeyay" value={stats.rented} tone="blue" loading={!listings} onClick={() => setTab('kireeyay')} />
        <StatCard icon={Building2} label="La iibiyay" value={stats.sold} tone="gray" loading={!listings} onClick={() => setTab('iibiyay')} />
        <StatCard icon={CalendarDays} label="Ballamaha" value={stats.appts} tone="gold" loading={!appts} onClick={() => setTab('ballamaha')} />
      </section>

      {/* ------------------------------------------------ tabs */}
      <div className="scrollbar-none -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <Segmented<Tab>
          label="Qaybaha"
          value={tab}
          onChange={(t) => {
            setEditing(null);
            setTab(t);
          }}
          className="min-w-max"
          options={[
            { value: 'soo-geli', label: editing ? 'Wax ka beddel' : 'Guri soo geli' },
            { value: 'guryaha', label: 'Guryahayga' },
            { value: 'sugaya', label: 'Sugaya xaqiijin' },
            { value: 'daabacay', label: 'La daabacay' },
            { value: 'kireeyay', label: 'La kireeyay' },
            { value: 'iibiyay', label: 'La iibiyay' },
            { value: 'ballamaha', label: 'Ballamaha' },
          ]}
        />
      </div>

      {/* ------------------------------------------------ panels */}
      {LISTING_TABS.includes(tab) ? (
        <section className="space-y-4">
          {listings === null ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 w-full rounded-2xl" />)
          ) : shown.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="Weli hanti ma aad soo gelin"
              description="Soo gali hantidaadii ugu horreysay. Admin ayaa xaqiijin doona ka hor intaan dadweynaha muujin."
              action={<Button icon={PlusCircle} onClick={() => setTab('soo-geli')}>Guri soo geli</Button>}
            />
          ) : (
            shown.map((l) => (
              <article key={l.id} className="card fade-in flex flex-col gap-4 p-4 sm:flex-row md:p-5">
                <PropertyImage src={l.photos[0]?.url} alt={l.title} className="h-36 w-full shrink-0 rounded-xl sm:h-28 sm:w-40" />
                <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <ModerationPill status={l.moderationStatus} />
                    {l.moderationStatus === 'approved' ? <AvailabilityPill status={l.availabilityStatus} /> : null}
                    <span className="text-xs text-muted">{CATEGORY_LABEL[l.category]} · {l.listingType === 'rent' ? 'Kiro' : 'Iib'}</span>
                    {/* Placeholder for future featured-listing payments. Intentionally inactive: no payment provider is connected. */}
                    <Pill tone="gray" icon={Sparkles} className="ml-auto" >Sare u qaad · dhawaan</Pill>
                  </div>
                  <div>
                    <h3 className="truncate text-base font-semibold">{l.title}</h3>
                    <p className="flex items-center gap-1 text-sm text-muted"><MapPin className="size-3.5" aria-hidden />{l.neighborhood}</p>
                    <p className="mt-0.5 text-sm font-bold text-brand-700">{formatListingPrice(l)}</p>
                  </div>
                  {l.moderationStatus === 'rejected' && l.reviewNote ? (
                    <p className="rounded-xl bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-700 ring-1 ring-red-100">Sababta diidmada: {l.reviewNote}</p>
                  ) : null}
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                    <Button variant="outline" size="sm" icon={Pencil} onClick={() => { setEditing(l); setTab('soo-geli'); }}>Wax ka beddel</Button>
                    {l.moderationStatus === 'approved' && l.availabilityStatus === 'available' ? (
                      <>
                        <Button variant="secondary" size="sm" onClick={() => changeAvailability(l, 'rented')}>La kireeyay</Button>
                        <Button variant="secondary" size="sm" onClick={() => changeAvailability(l, 'sold')}>La iibiyay</Button>
                      </>
                    ) : null}
                    {l.availabilityStatus !== 'available' && l.moderationStatus === 'approved' ? (
                      <Button variant="secondary" size="sm" onClick={() => changeAvailability(l, 'available')}>Dib u daabac</Button>
                    ) : null}
                    {l.moderationStatus !== 'approved' ? (
                      <Button variant="ghost" size="sm" icon={Trash2} className="text-red-600 hover:bg-red-50" onClick={() => setToDelete(l)}>Tirtir</Button>
                    ) : null}
                  </div>
                </div>
              </article>
            ))
          )}
        </section>
      ) : null}

      {tab === 'soo-geli' ? (
        <section className="space-y-5">
          <div>
            <h2 className="text-xl font-bold">{editing ? 'Wax ka beddel hanti' : 'Guri soo geli'}</h2>
            <p className="mt-1 text-sm text-muted">
              {editing ? 'Beddelka hanti la daabacay waxay dib u gashaa xaqiijin.' : 'Buuxi foomka hoose. Hantidu waxay u baahan tahay ansixin admin ka hor intaysan dadweynaha muuqan.'}
            </p>
          </div>
          <ErrorBoundary label="Foomka">

          <ListingForm
            key={editing?.id ?? 'new'}
            actor={profile}
            initial={editing}
            onCancel={() => {
              setEditing(null);
              setTab('guryaha');
            }}
            onSaved={() => {
              setEditing(null);
              setTab('guryaha');
              void reload();
            }}
          />
          </ErrorBoundary>
        </section>
      ) : null}

      {tab === 'ballamaha' ? (
        <section className="space-y-3">
          <p className="text-sm text-muted">Ballamaha guryahaaga. Admin-ka ayaa ansixin doona ama diidi doona.</p>
          {appts === null ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)
          ) : appts.length === 0 ? (
            <EmptyState icon={CalendarDays} title="Ballan ma jiro" description="Marka qof codsado inuu hanti arko, halkan ayay ka muuqan doonaan." />
          ) : (
            appts.map((a) => (
              <article key={a.id} className="card fade-in flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <AppointmentPill status={a.status} />
                    <span className="truncate text-sm font-semibold">{a.listingTitle ?? 'Hanti'}</span>
                  </div>
                  <p className="text-sm font-medium">{a.fullName}</p>
                  <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                    <span className="flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden />{formatDateSo(a.requestedDate)}, {a.requestedTime}</span>
                    <a href={`tel:${a.phone.replace(/\s/g, '')}`} className="flex items-center gap-1.5 font-medium text-brand-700 hover:underline"><Phone className="size-4" aria-hidden />{a.phone}</a>
                  </p>
                  {a.message ? <p className="text-sm text-ink/75">“{a.message}”</p> : null}
                </div>
                <span className="text-xs text-muted">{APPOINTMENT_STATUS_LABEL[a.status]}</span>
              </article>
            ))
          )}
          <div className="pt-2">
            <Link to="/ballamo" className="text-sm font-semibold text-brand-700 hover:underline">Codsiyadaada shakhsi ahaaneed →</Link>
          </div>
        </section>
      ) : null}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title="Ma hubtaa inaad tirtirto hantan?"
        description={toDelete ? `"${toDelete.title}" iyo sawirradeeda waa la tirtiri doonaa.` : undefined}
        confirmLabel="Haa, tirtir"
        danger
        busy={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

const TONES: Record<string, string> = {
  amber: 'bg-amber-50 text-amber-700',
  brand: 'bg-brand-50 text-brand-700',
  blue: 'bg-sky-50 text-sky-700',
  gray: 'bg-black/[0.04] text-ink/70',
  gold: 'bg-gold-soft text-gold-deep',
};

function StatCard({ icon: Icon, label, value, tone, loading, onClick }: { icon: typeof Clock; label: string; value: number; tone: string; loading?: boolean; onClick?: () => void }) {
  const body = (
    <>
      <span className={cn('grid size-9 place-items-center rounded-xl', TONES[tone])}>
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <div>
        {loading ? <Skeleton className="h-7 w-12" /> : <p className="text-2xl font-bold">{value}</p>}
        <p className="text-xs font-medium text-muted">{label}</p>
      </div>
    </>
  );
  if (!onClick) return <div className="card flex flex-col gap-3 p-4">{body}</div>;
  return (
    <button type="button" onClick={onClick} className="card flex flex-col gap-3 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-lift">
      {body}
    </button>
  );
}

