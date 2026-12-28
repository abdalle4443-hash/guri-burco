import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Building2, CalendarDays, CheckCircle2, Clock, Flag, LayoutDashboard, Lock, MapPin, Pencil, Phone, ShieldCheck, ShieldX, Trash2, UserCheck, UserX, Users, X, Check, Ban, Undo2, Sparkles,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import {
  deleteListing, listAppointments, listManageableListings, listReports, listUsers, setAppointmentStatus, setAvailability, setListingVerified, setModeration, setReportStatus, updateUserFlags,
} from '../lib/api';
import { AMENITIES, APPOINTMENT_STATUS_LABEL, CATEGORY_LABEL, ROLE_LABEL } from '../lib/constants';
import { formatDateSo, formatListingPrice, formatSize, friendlyError, initials } from '../lib/format';
import type { Appointment, AppointmentStatus, AvailabilityStatus, Listing, Profile, Report, ReportStatus } from '../lib/types';
import { ListingForm } from '../components/ListingForm';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MapView } from '../components/MapView';
import { PropertyImage } from '../components/PropertyImage';
import { AppointmentPill, AvailabilityPill, ModerationPill, ReportPill, VerifiedAgentBadge } from '../components/StatusBadges';
import { Button, EmptyState, LinkButton, Modal, Pill, Select, Skeleton } from '../components/ui';
import { Segmented } from '../components/FilterDropdown';
import { cn } from '../utils/cn';

type Section = 'muuqaal' | 'sugaya' | 'guryaha' | 'wakiillada' | 'ballamaha' | 'warbixinno';

const SECTIONS: { key: Section; label: string; icon: typeof Users }[] = [
  { key: 'muuqaal', label: 'Muuqaal', icon: LayoutDashboard },
  { key: 'sugaya', label: 'Sugaya ansixin', icon: Clock },
  { key: 'guryaha', label: 'Dhammaan guryaha', icon: Building2 },
  { key: 'wakiillada', label: 'Wakiillada', icon: Users },
  { key: 'ballamaha', label: 'Ballamaha', icon: CalendarDays },
  { key: 'warbixinno', label: 'Warbixinno', icon: Flag },
];

interface Data {
  listings: Listing[];
  users: Profile[];
  appts: Appointment[];
  reports: Report[];
}

export default function AdminPage() {
  const { profile, loading } = useAuth();

  if (loading) return <div className="mx-auto max-w-6xl px-4 py-10"><Skeleton className="h-10 w-72" /></div>;
  if (!profile) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <EmptyState icon={Lock} title="Gal akoonkaaga" description="Maamulka sare waa u furan yahay admin-ka kaliya." action={<LinkButton to="/akoon" icon={ShieldCheck}>Gal</LinkButton>} />
      </div>
    );
  }
  if (profile.role !== 'admin' || profile.isSuspended) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <EmptyState icon={ShieldX} title="Oggolaansho ma haysto" description="Bogaan waa u furan yahay maamulayaasha GURI kaliya. Ma tihiin admin?" action={<LinkButton to="/" variant="outline">Bogga hore</LinkButton>} />
      </div>
    );
  }
  return <AdminConsole profile={profile} />;
}

function AdminConsole({ profile }: { profile: Profile }) {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const section = (params.get('tab') as Section) || 'muuqaal';
  const go = (s: Section) => setParams({ tab: s }, { replace: true });
  const [data, setData] = useState<Data | null>(null);
  const [editing, setEditing] = useState<Listing | null>(null);

  const reload = useCallback(async () => {
    try {
      const [listings, users, appts, reports] = await Promise.all([
        listManageableListings(profile),
        listUsers(),
        listAppointments(profile),
        listReports(),
      ]);
      setData({ listings, users, appts, reports });
    } catch (e) {
      toast.show(friendlyError(e), 'error');
    }
  }, [profile, toast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const pendingCount = data?.listings.filter((l) => l.moderationStatus === 'pending').length ?? 0;
  const openReports = data?.reports.filter((r) => r.status === 'open').length ?? 0;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-5 md:px-8 md:pt-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">Maamul sare</p>
          <h1 className="mt-1 text-[28px] font-bold leading-tight md:text-4xl">Maamul sare · <span className="text-brand-700">GURI</span></h1>
          <p className="mt-1.5 text-sm text-muted">Ansixi hantida, xaqiiji wakiillada, maamul ballamaha iyo warbixinnada.</p>
        </div>
      </header>

      <div className="grid gap-7 lg:grid-cols-[240px_minmax(0,1fr)]">
        {/* sidebar / tabs */}
        <nav aria-label="Qaybaha admin" className="scrollbar-none -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
          {SECTIONS.map((s) => {
            const on = section === s.key;
            const badge = s.key === 'sugaya' ? pendingCount : s.key === 'warbixinno' ? openReports : 0;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => { setEditing(null); go(s.key); }}
                aria-current={on ? 'page' : undefined}
                className={cn(
                  'flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition',
                  on ? 'bg-white text-brand-700 shadow-card ring-1 ring-line' : 'text-muted hover:bg-white/70 hover:text-ink',
                )}
              >
                <s.icon className="size-[18px] shrink-0" aria-hidden />
                <span className="flex-1 whitespace-nowrap">{s.label}</span>
                {badge > 0 ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1.5 text-[11px] font-bold text-ink">{badge}</span> : null}
              </button>
            );
          })}
        </nav>

        <div className="min-w-0">
          {section === 'muuqaal' ? <Overview data={data} onGo={go} /> : null}
          {section === 'sugaya' ? <PendingView data={data} reload={reload} onEdit={(l) => setEditing(l)} /> : null}
          {section === 'guryaha' ? <AllListingsView data={data} reload={reload} onEdit={(l) => setEditing(l)} /> : null}
          {section === 'wakiillada' ? <AgentsView data={data} reload={reload} /> : null}
          {section === 'ballamaha' ? <AppointmentsView data={data} reload={reload} /> : null}
          {section === 'warbixinno' ? <ReportsView data={data} reload={reload} /> : null}
        </div>
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Wax ka beddel hanti" description="Admin ayaa wax ka beddeli kara macluumaadka hantida." size="xl">
        {editing ? (
          <ErrorBoundary label="Foomka">

          <ListingForm
            key={editing.id}
            actor={profile}
            initial={editing}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              void reload();
            }}
          />
          </ErrorBoundary>
        ) : null}
      </Modal>
    </div>
  );
}

// ============================================================ overview
function Overview({ data, onGo }: { data: Data | null; onGo: (s: Section) => void }) {
  const stats = useMemo(() => {
    if (!data) return null;
    const agents = data.users.filter((u) => u.role === 'agent');
    return {
      total: data.listings.length,
      pending: data.listings.filter((l) => l.moderationStatus === 'pending').length,
      published: data.listings.filter((l) => l.moderationStatus === 'approved' && l.availabilityStatus === 'available').length,
      registeredAgents: data.users.filter((u) => u.role !== 'user' || u.agentRequested).length,
      verifiedAgents: agents.filter((a) => a.isVerified).length,
      appointments: data.appts.length,
      reports: data.reports.filter((r) => r.status === 'open').length,
    };
  }, [data]);

  const items: { label: string; value?: number; icon: typeof Users; tone: string }[] = [
    { label: 'Wadarta guryaha', value: stats?.total, icon: Building2, tone: 'bg-brand-50 text-brand-700' },
    { label: 'Sugaya ansixin', value: stats?.pending, icon: Clock, tone: 'bg-amber-50 text-amber-700' },
    { label: 'La daabacay', value: stats?.published, icon: CheckCircle2, tone: 'bg-brand-50 text-brand-700' },
    { label: 'Wakiillada diiwaangashan', value: stats?.registeredAgents, icon: Users, tone: 'bg-sky-50 text-sky-700' },
    { label: 'Wakiillada la xaqiijiyay', value: stats?.verifiedAgents, icon: ShieldCheck, tone: 'bg-brand-50 text-brand-700' },
    { label: 'Wadarta ballamaha', value: stats?.appointments, icon: CalendarDays, tone: 'bg-gold-soft text-gold-deep' },
    { label: 'Warbixinno furan', value: stats?.reports, icon: Flag, tone: 'bg-red-50 text-red-700' },
  ];

  const pending = data?.listings.filter((l) => l.moderationStatus === 'pending').slice(0, 4) ?? [];

  return (
    <div className="space-y-7">
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {items.map((it) => (
          <div key={it.label} className="card p-4">
            <span className={cn('grid size-9 place-items-center rounded-xl', it.tone)}><it.icon className="size-[18px]" aria-hidden /></span>
            <div className="mt-3">
              {it.value === undefined ? <Skeleton className="h-7 w-14" /> : <p className="text-2xl font-bold">{it.value}</p>}
              <p className="mt-0.5 text-xs font-medium leading-snug text-muted">{it.label}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="card p-5 md:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Ansixin degdeg ah</h2>
            <p className="text-sm text-muted">Hantida ugu dambeysay ee sugaysa xaqiijin.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => onGo('sugaya')}>Dhammaan</Button>
        </div>
        {!data ? (
          <Skeleton className="h-20 w-full" />
        ) : pending.length === 0 ? (
          <p className="rounded-xl bg-surface px-4 py-6 text-center text-sm text-muted">Ma jiraan hanti sugaysa xaqiijin. Waa shaqo dhammaatay ✓</p>
        ) : (
          <ul className="divide-y divide-line">
            {pending.map((l) => (
              <li key={l.id} className="flex items-center gap-3 py-3">
                <PropertyImage src={l.photos[0]?.url} alt="" className="size-12 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{l.title}</p>
                  <p className="truncate text-xs text-muted">{l.agent?.name ?? 'Wakiil'} · {l.neighborhood}</p>
                </div>
                <Button size="sm" variant="secondary" onClick={() => onGo('sugaya')}>Eeg</Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

// ============================================================ pending review
function PendingView({ data, reload, onEdit }: { data: Data | null; reload: () => Promise<void>; onEdit: (l: Listing) => void }) {
  const toast = useToast();
  const [rejectTarget, setRejectTarget] = useState<Listing | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = data?.listings.filter((l) => l.moderationStatus === 'pending') ?? null;

  const approve = async (l: Listing) => {
    setBusy(true);
    try {
      await setModeration(l.id, 'approved', null);
      toast.show('Hantida waa la ansixiyay. Hadda waa la arki karaa dadweynaha.', 'success');
      await reload();
    } catch (e) {
      toast.show(friendlyError(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  const reject = async (note: string) => {
    if (!rejectTarget) return;
    setBusy(true);
    try {
      await setModeration(rejectTarget.id, 'rejected', note || null);
      toast.show('Hantida waa la diiday.', 'success');
      setRejectTarget(null);
      await reload();
    } catch (e) {
      toast.show(friendlyError(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteListing(deleteTarget.id);
      toast.show('Hantida waa la tirtiray.', 'success');
      setDeleteTarget(null);
      await reload();
    } catch (e) {
      toast.show(friendlyError(e), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (!pending) return <Skeleton className="h-64 w-full" />;
  if (pending.length === 0) {
    return <EmptyState icon={CheckCircle2} title="Ma jiraan hanti sugaysa" description="Marka wakiil cusub hanti soo geliyo, halkan ayay ka muuqan doontaa si aad u eegto." />;
  }

  return (
    <div className="space-y-5">
      {pending.map((l) => (
        <PendingCard
          key={l.id}
          listing={l}
          busy={busy}
          onApprove={() => approve(l)}
          onReject={() => setRejectTarget(l)}
          onEdit={() => onEdit(l)}
          onRemove={() => setDeleteTarget(l)}
        />
      ))}

      <ConfirmDialog
        open={!!rejectTarget}
        onClose={() => setRejectTarget(null)}
        title="Diid hantidan?"
        description={rejectTarget ? `"${rejectTarget.title}" ma muuqan doonto dadweynaha.` : undefined}
        confirmLabel="Diid hantida"
        danger
        withNote
        notePlaceholder="Tusaale: Sawirada ma cad, ama goobta ma saxda."
        busy={busy}
        onConfirm={reject}
      />
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Tirtir hantida?"
        description="Tan kuma noqon karto. Sawirrada iyo ballamaha la xidhiidha ayaa la tirtiri doonaa."
        confirmLabel="Haa, tirtir"
        danger
        busy={busy}
        onConfirm={remove}
      />
    </div>
  );
}

function PendingCard({
  listing: l,
  busy,
  onApprove,
  onReject,
  onEdit,
  onRemove,
}: {
  listing: Listing;
  busy: boolean;
  onApprove: () => void;
  onReject: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const [viewer, setViewer] = useState<number | null>(null);
  const [showMap, setShowMap] = useState(false);
  return (
    <article className="card fade-in overflow-hidden">
      <div className="grid gap-0 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* photos */}
        <div className="border-b border-line p-4 lg:border-b-0 lg:border-r">
          <div className="grid grid-cols-3 gap-2">
            {l.photos.length === 0 ? (
              <div className="col-span-3 rounded-xl bg-amber-50 p-6 text-center text-sm text-amber-700">Sawir ma jiro</div>
            ) : (
              l.photos.slice(0, 6).map((p, i) => (
                <button key={p.id} type="button" onClick={() => setViewer(i)} className={cn('relative overflow-hidden rounded-xl ring-1 ring-line transition hover:ring-brand-400', i === 0 ? 'col-span-2 row-span-2 aspect-square' : 'aspect-[4/3]')} aria-label={`Fur sawirka ${i + 1}`}>
                  <PropertyImage src={p.url} alt={`${l.title} ${i + 1}`} className="h-full w-full" />
                  {i === 5 && l.photos.length > 6 ? <span className="absolute inset-0 grid place-items-center bg-ink/55 text-sm font-semibold text-white">+{l.photos.length - 6}</span> : null}
                </button>
              ))
            )}
          </div>
          <p className="mt-2 text-xs text-muted">{l.photos.length} sawir · riix si aad u eegto</p>
        </div>

        {/* details */}
        <div className="flex flex-col gap-4 p-5 md:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <ModerationPill status={l.moderationStatus} />
            <Pill tone="gray">{l.listingType === 'rent' ? 'Kiro' : 'Iib'} · {CATEGORY_LABEL[l.category]}</Pill>
          </div>
          <div>
            <h3 className="text-lg font-semibold leading-snug">{l.title}</h3>
            <p className="mt-1 flex items-center gap-1 text-sm text-muted"><MapPin className="size-4" aria-hidden />{l.neighborhood}, {l.cityName}</p>
            <p className="mt-2 text-xl font-bold text-brand-700">{formatListingPrice(l)}</p>
          </div>
          <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            <Fact label="Qolal" value={l.category === 'land' ? '—' : String(l.bedrooms)} />
            <Fact label="Musqul" value={l.category === 'land' ? '—' : String(l.bathrooms)} />
            <Fact label="Baaxad" value={formatSize(l.sizeM2)} />
            <Fact label="Baarkin" value={l.parkingInfo || 'Ma jiro'} />
          </dl>
          <div className="flex flex-wrap gap-1.5">
            {AMENITIES.filter((a) => l.amenities.includes(a.key)).map((a) => (
              <span key={a.key} className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
                <a.icon className="size-3.5" aria-hidden />{a.label}
              </span>
            ))}
            {l.amenities.length === 0 ? <span className="text-xs text-muted">Adeegyo lama sheegin</span> : null}
          </div>
          <p className="line-clamp-4 whitespace-pre-line text-sm leading-relaxed text-ink/75">{l.description}</p>

          <div className="rounded-xl bg-surface p-3.5 text-sm">
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              {l.agent?.name ?? 'Wakiil'}
              <VerifiedAgentBadge verified={!!l.agent?.verified} />
            </p>
            {l.agent?.whatsapp ? (
              <p className="mt-1 flex items-center gap-1.5 text-muted"><Phone className="size-3.5" aria-hidden />+{l.agent.whatsapp}</p>
            ) : null}
          </div>

          <button type="button" onClick={() => setShowMap((s) => !s)} className="flex items-center justify-between rounded-xl border border-line px-3.5 py-2.5 text-sm font-medium transition hover:border-brand-200">
            <span className="flex items-center gap-2"><MapPin className="size-4 text-brand-600" aria-hidden /> Eeg goobta map-ka</span>
            <span className="text-xs text-muted">{showMap ? 'Qari' : 'Muuji'}</span>
          </button>
          {showMap ? (
            <div className="fade-in relative h-56 overflow-hidden rounded-xl ring-1 ring-line">
              <MapView className="h-full w-full" listings={[l]} selectedId={l.id} clustered={false} initialCenter={[l.latitude, l.longitude]} initialZoom={16} />
            </div>
          ) : null}

          <div className="mt-auto grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4">
            <Button icon={Check} onClick={onApprove} loading={busy} className="col-span-2 sm:col-span-1">Ansixi</Button>
            <Button variant="danger" icon={Ban} onClick={onReject} disabled={busy}>Diid</Button>
            <Button variant="outline" icon={Pencil} onClick={onEdit} disabled={busy}>Wax ka beddel</Button>
            <Button variant="ghost" icon={Trash2} onClick={onRemove} disabled={busy} className="text-red-600 hover:bg-red-50">Tirtir</Button>
          </div>
        </div>
      </div>

      <Lightbox photos={l.photos.map((p) => p.url)} index={viewer} onClose={() => setViewer(null)} onIndex={setViewer} title={l.title} />
    </article>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-surface px-3 py-2.5">
      <dt className="text-[11px] font-medium text-muted">{label}</dt>
      <dd className="truncate font-semibold">{value}</dd>
    </div>
  );
}

function Lightbox({
  photos,
  index,
  onClose,
  onIndex,
  title,
}: {
  photos: string[];
  index: number | null;
  onClose: () => void;
  onIndex: (i: number) => void;
  title: string;
}) {
  const open = index !== null;
  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') onIndex((index + 1) % photos.length);
      if (e.key === 'ArrowLeft') onIndex((index - 1 + photos.length) % photos.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, photos.length, onIndex]);

  if (!open || index === null) return null;
  return (
    <div className="fade-in fixed inset-0 z-[1500] flex flex-col bg-ink/95 p-4" role="dialog" aria-modal="true" aria-label={`Sawirrada: ${title}`}>
      <div className="flex items-center justify-between text-white">
        <p className="text-sm font-medium">{index + 1} / {photos.length}</p>
        <button type="button" onClick={onClose} aria-label="Xir" className="grid size-10 place-items-center rounded-full bg-white/10 hover:bg-white/20"><X className="size-5" /></button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center">
        <img src={photos[index]} alt={`${title} ${index + 1}`} className="max-h-full max-w-full rounded-xl object-contain" />
        {photos.length > 1 ? (
          <>
            <button type="button" onClick={() => onIndex((index - 1 + photos.length) % photos.length)} className="absolute left-2 grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25" aria-label="Hore">←</button>
            <button type="button" onClick={() => onIndex((index + 1) % photos.length)} className="absolute right-2 grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25" aria-label="Xiga">→</button>
          </>
        ) : null}
      </div>
    </div>
  );
}

// ============================================================ all listings
function AllListingsView({ data, reload, onEdit }: { data: Data | null; reload: () => Promise<void>; onEdit: (l: Listing) => void }) {
  const toast = useToast();
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null);
  const [busy, setBusy] = useState(false);

  const rows = useMemo(() => {
    if (!data) return null;
    return data.listings.filter((l) => filter === 'all' || l.moderationStatus === filter);
  }, [data, filter]);

  const act = async (fn: () => Promise<void>, ok: string) => {
    try {
      await fn();
      toast.show(ok, 'success');
      await reload();
    } catch (e) {
      toast.show(friendlyError(e), 'error');
    }
  };

  return (
    <div className="space-y-4">
      <Segmented<typeof filter>
        label="Xaaladda"
        value={filter}
        onChange={setFilter}
        className="max-w-full overflow-x-auto"
        options={[
          { value: 'all', label: 'Dhammaan' },
          { value: 'pending', label: 'Sugaya' },
          { value: 'approved', label: 'La daabacay' },
          { value: 'rejected', label: 'La diiday' },
        ]}
      />
      {!rows ? (
        <Skeleton className="h-40 w-full" />
      ) : rows.length === 0 ? (
        <EmptyState icon={Building2} title="Hanti ma jirto" description="Hanti cusub marka wakiil soo geliyo, halkan ayay ka muuqan doonaan." />
      ) : (
        <div className="card divide-y divide-line overflow-hidden">
          {rows.map((l) => (
            <div key={l.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:gap-4">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <PropertyImage src={l.photos[0]?.url} alt="" className="size-14 shrink-0 rounded-xl" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{l.title}</p>
                  <p className="truncate text-xs text-muted">{l.agent?.name ?? 'Wakiil'} · {l.neighborhood} · {formatListingPrice(l)}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <ModerationPill status={l.moderationStatus} />
                    {l.moderationStatus === 'approved' ? <AvailabilityPill status={l.availabilityStatus} /> : null}
                    {l.isVerifiedListing ? <Pill tone="brand" icon={ShieldCheck}>La xaqiijiyay</Pill> : null}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 md:justify-end">
                {l.moderationStatus === 'approved' ? (
                  <>
                    <Select
                      aria-label="Xaaladda diyaarinta"
                      className="h-9 w-40 text-[13px]"
                      value={l.availabilityStatus}
                      onChange={(e) => act(() => setAvailability(l.id, e.target.value as AvailabilityStatus), 'Xaaladda waa la cusboonaysiiyay.')}
                    >
                      {(['available', 'rented', 'sold'] as AvailabilityStatus[]).map((s) => (
                        <option key={s} value={s}>{AVAILABILITY_TEXT[s]}</option>
                      ))}
                    </Select>
                    <Button size="sm" variant={l.isVerifiedListing ? 'secondary' : 'outline'} icon={ShieldCheck} onClick={() => act(() => setListingVerified(l.id, !l.isVerifiedListing), l.isVerifiedListing ? 'Xaqiijinta waa la qaaday.' : 'Hantida waa la xaqiijiyay.')}>
                      {l.isVerifiedListing ? 'Ka saar xaqiijin' : 'Xaqiiji hanti'}
                    </Button>
                  </>
                ) : null}
                <Button size="sm" variant="outline" icon={Pencil} onClick={() => onEdit(l)}>Wax ka beddel</Button>
                <Button size="sm" variant="ghost" icon={Trash2} className="text-red-600 hover:bg-red-50" onClick={() => setDeleteTarget(l)}>Tirtir</Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Tirtir hantida?"
        description={deleteTarget ? `"${deleteTarget.title}" iyo sawirradeeda waa la tirtiri doonaa.` : undefined}
        confirmLabel="Haa, tirtir"
        danger
        busy={busy}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setBusy(true);
          try {
            await deleteListing(deleteTarget.id);
            toast.show('Hantida waa la tirtiray.', 'success');
            setDeleteTarget(null);
            await reload();
          } catch (e) {
            toast.show(friendlyError(e), 'error');
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}

const AVAILABILITY_TEXT: Record<AvailabilityStatus, string> = {
  available: 'Diyaar u ah',
  rented: 'La kireeyay',
  sold: 'La iibiyay',
};

// ============================================================ agents
function AgentsView({ data, reload }: { data: Data | null; reload: () => Promise<void> }) {
  const toast = useToast();
  const [filter, setFilter] = useState<'requests' | 'agents' | 'all'>('requests');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<Profile | null>(null);

  const rows = useMemo(() => {
    if (!data) return null;
    const list = data.users.filter((u) => u.role !== 'admin');
    if (filter === 'requests') return list.filter((u) => u.role === 'user' && u.agentRequested);
    if (filter === 'agents') return list.filter((u) => u.role === 'agent');
    return list;
  }, [data, filter]);

  const run = async (id: string, patch: Parameters<typeof updateUserFlags>[1], ok: string) => {
    setBusyId(id);
    try {
      await updateUserFlags(id, patch);
      toast.show(ok, 'success');
      await reload();
    } catch (e) {
      toast.show(friendlyError(e), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <Segmented<typeof filter>
        label="Liiska"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'requests', label: 'Codsiyada' },
          { value: 'agents', label: 'Wakiillada' },
          { value: 'all', label: 'Dhammaan' },
        ]}
      />
      {!rows ? (
        <Skeleton className="h-40 w-full" />
      ) : rows.length === 0 ? (
        <EmptyState icon={Users} title={filter === 'requests' ? 'Codso sugaya ma jiro' : 'Liis ma jiro'} description="Marka isticmaale codsado inuu noqdo wakiil, halkan ayuu ka muuqan doonaa." />
      ) : (
        <div className="card divide-y divide-line overflow-hidden">
          {rows.map((u) => {
            const busy = busyId === u.id;
            return (
              <div key={u.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:gap-4">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-sm font-bold text-brand-700">{initials(u.fullName || u.email)}</span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      <span className="truncate">{u.fullName || 'Magac lama qorin'}</span>
                      <Pill tone={u.role === 'agent' ? 'brand' : 'gray'}>{ROLE_LABEL[u.role]}</Pill>
                      {u.role === 'user' && u.agentRequested ? <Pill tone="amber">Codso sugaya</Pill> : null}
                      {u.role === 'agent' && u.isVerified ? <VerifiedAgentBadge verified /> : null}
                      {u.isSuspended ? <Pill tone="red">La joojiyay</Pill> : null}
                    </p>
                    <p className="truncate text-xs text-muted">{u.email}{u.whatsapp ? ` · WhatsApp +${u.whatsapp}` : ''}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 md:justify-end">
                  {u.role === 'user' && u.agentRequested ? (
                    <>
                      <Button size="sm" icon={UserCheck} loading={busy} onClick={() => run(u.id, { role: 'agent' }, 'Akoonka waa wakiil ahaa.')}>Ansixi wakiil</Button>
                      <Button size="sm" variant="ghost" icon={UserX} disabled={busy} onClick={() => run(u.id, { agentRequested: false }, 'Codsiga waa la diiday.')}>Diid codsiga</Button>
                    </>
                  ) : null}
                  {u.role === 'agent' ? (
                    <>
                      <Button size="sm" variant={u.isVerified ? 'secondary' : 'primary'} icon={ShieldCheck} disabled={busy} loading={busy} onClick={() => run(u.id, { isVerified: !u.isVerified }, u.isVerified ? 'Xaqiijinta waa la qaaday.' : 'Wakiilka waa la xaqiijiyay.')}>
                        {u.isVerified ? 'Ka saar xaqiijin' : 'Xaqiiji wakiil'}
                      </Button>
                      <Button size="sm" variant="ghost" icon={Undo2} disabled={busy} onClick={() => run(u.id, { role: 'user' }, 'Akoonka waa isticmaale caadi ah.')}>Ka saar wakiil</Button>
                    </>
                  ) : null}
                  {u.role !== 'admin' ? (
                    u.isSuspended ? (
                      <Button size="sm" variant="outline" disabled={busy} onClick={() => run(u.id, { isSuspended: false }, 'Akoonka waa la furay.')}>Fur akoon</Button>
                    ) : (
                      <Button size="sm" variant="danger" icon={Ban} disabled={busy} onClick={() => setSuspendTarget(u)}>Joojin akoon</Button>
                    )
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <ConfirmDialog
        open={!!suspendTarget}
        onClose={() => setSuspendTarget(null)}
        title="Jooji akoonkan?"
        description={suspendTarget ? `${suspendTarget.fullName || suspendTarget.email} ma geli karo ma daabacdo hanti. Hantidiisa dadweynaha way ka dhuumanaysaa.` : undefined}
        confirmLabel="Joojin akoonka"
        danger
        onConfirm={async () => {
          if (!suspendTarget) return;
          await run(suspendTarget.id, { isSuspended: true }, 'Akoonka waa la joojiyay.');
          setSuspendTarget(null);
        }}
      />
    </div>
  );
}

// ============================================================ appointments
function AppointmentsView({ data, reload }: { data: Data | null; reload: () => Promise<void> }) {
  const toast = useToast();
  const [filter, setFilter] = useState<'all' | AppointmentStatus>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const rows = useMemo(() => (data ? data.appts.filter((a) => filter === 'all' || a.status === filter) : null), [data, filter]);

  const set = async (a: Appointment, status: AppointmentStatus) => {
    setBusyId(a.id);
    try {
      await setAppointmentStatus(a.id, status, null);
      toast.show(`Xaaladda: ${APPOINTMENT_STATUS_LABEL[status]}`, 'success');
      await reload();
    } catch (e) {
      toast.show(friendlyError(e), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="scrollbar-none -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <Segmented<typeof filter>
          label="Xaaladda"
          value={filter}
          onChange={setFilter}
          className="min-w-max"
          options={[
            { value: 'all', label: 'Dhammaan' },
            { value: 'pending', label: APPOINTMENT_STATUS_LABEL.pending },
            { value: 'approved', label: APPOINTMENT_STATUS_LABEL.approved },
            { value: 'completed', label: APPOINTMENT_STATUS_LABEL.completed },
            { value: 'rejected', label: APPOINTMENT_STATUS_LABEL.rejected },
          ]}
        />
      </div>
      {!rows ? (
        <Skeleton className="h-40 w-full" />
      ) : rows.length === 0 ? (
        <EmptyState icon={CalendarDays} title="Ballan ma jiro" description="Codsiyada ballamaha ee dadweynaha halkan ayay ka muuqan doonaan." />
      ) : (
        <div className="card divide-y divide-line overflow-hidden">
          {rows.map((a) => (
            <div key={a.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:gap-4">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <AppointmentPill status={a.status} />
                  <span className="truncate text-sm font-semibold">{a.listingTitle ?? 'Hanti'}</span>
                </div>
                <p className="text-sm text-ink/80">{a.fullName} · <a href={`tel:${a.phone.replace(/\s/g, '')}`} className="font-medium text-brand-700 hover:underline">{a.phone}</a></p>
                <p className="text-xs text-muted">{formatDateSo(a.requestedDate)}, {a.requestedTime} · la codsaday {formatDateSo(a.createdAt.slice(0, 10))}</p>
                {a.message ? <p className="text-xs text-muted">“{a.message}”</p> : null}
              </div>
              <div className="flex flex-wrap items-center gap-2 md:justify-end">
                {a.status === 'pending' ? (
                  <>
                    <Button size="sm" icon={Check} loading={busyId === a.id} onClick={() => set(a, 'approved')}>Ansixi</Button>
                    <Button size="sm" variant="danger" icon={Ban} disabled={busyId === a.id} onClick={() => set(a, 'rejected')}>Diid</Button>
                  </>
                ) : null}
                {a.status === 'approved' ? (
                  <>
                    <Button size="sm" variant="secondary" icon={Sparkles} loading={busyId === a.id} onClick={() => set(a, 'completed')}>Waa dhammaatay</Button>
                    <Button size="sm" variant="ghost" disabled={busyId === a.id} onClick={() => set(a, 'rejected')}>Diid</Button>
                  </>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================ reports
function ReportsView({ data, reload }: { data: Data | null; reload: () => Promise<void> }) {
  const toast = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'open' | 'all'>('open');
  const rows = useMemo(() => (data ? data.reports.filter((r) => filter === 'all' || r.status === 'open') : null), [data, filter]);

  const set = async (r: Report, status: ReportStatus) => {
    setBusyId(r.id);
    try {
      await setReportStatus(r.id, status);
      toast.show(status === 'resolved' ? 'Warbixinta waa la xallay.' : 'Warbixinta waa la iska indhoolay.', 'success');
      await reload();
    } catch (e) {
      toast.show(friendlyError(e), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <Segmented<typeof filter>
        label="Warbixinno"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'open', label: 'Furan' },
          { value: 'all', label: 'Dhammaan' },
        ]}
      />
      {!rows ? (
        <Skeleton className="h-40 w-full" />
      ) : rows.length === 0 ? (
        <EmptyState icon={Flag} title="Warbixin ma jiro" description="Marka qof hanti warbixiyo, halkan ayay ka muuqan doonaan." />
      ) : (
        <div className="card divide-y divide-line overflow-hidden">
          {rows.map((r) => (
            <div key={r.id} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:gap-4">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <ReportPill status={r.status} />
                  <span className="text-sm font-semibold">{r.reason}</span>
                </div>
                <p className="truncate text-sm text-ink/80">
                  <Link to={`/hanti/${r.listingId}`} className="font-medium text-brand-700 hover:underline">{r.listingTitle ?? 'Hanti'}</Link>
                </p>
                {r.details ? <p className="text-xs leading-relaxed text-muted">{r.details}</p> : null}
                <p className="text-xs text-muted">{formatDateSo(r.createdAt.slice(0, 10))}</p>
              </div>
              {r.status === 'open' ? (
                <div className="flex flex-wrap gap-2 md:justify-end">
                  <Button size="sm" variant="secondary" icon={Check} loading={busyId === r.id} onClick={() => set(r, 'resolved')}>Xalli</Button>
                  <Button size="sm" variant="ghost" disabled={busyId === r.id} onClick={() => set(r, 'dismissed')}>Iska indho</Button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

