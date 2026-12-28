import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, CalendarX, Clock, MapPin, MessageSquareText, ShieldCheck, Briefcase } from 'lucide-react';
import { listAppointments } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatDateSo } from '../lib/format';
import type { Appointment, AppointmentStatus } from '../lib/types';
import { Segmented } from '../components/FilterDropdown';
import { AppointmentPill } from '../components/StatusBadges';
import { EmptyState, LinkButton, Pill, Skeleton } from '../components/ui';
import { APPOINTMENT_STATUS_LABEL } from '../lib/constants';

type Tab = 'all' | AppointmentStatus;

export default function AppointmentsPage() {
  const { profile, loading: authLoading } = useAuth();
  const [items, setItems] = useState<Appointment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('all');

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;
    setItems(null);
    listAppointments(profile)
      .then((rows) => !cancelled && setItems(rows))
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : 'Cilad ayaa dhacday.'));
    return () => {
      cancelled = true;
    };
  }, [profile, authLoading]);

  const filtered = useMemo(() => (items ?? []).filter((a) => tab === 'all' || a.status === tab), [items, tab]);
  const isStaff = profile?.role === 'agent' || profile?.role === 'admin';

  return (
    <div className="mx-auto max-w-4xl px-4 pb-10 pt-5 md:px-8 md:pt-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">Codsiyadaada</p>
          <h1 className="mt-1 text-[28px] font-bold leading-tight md:text-4xl">Ballamo</h1>
          <p className="mt-1.5 text-sm text-muted">Arag xaaladda ballamaha aad codsatay oo la xidhiidh wakiilka.</p>
        </div>
        {isStaff ? (
          <LinkButton to={profile?.role === 'admin' ? '/admin?tab=ballamaha' : '/maamul?tab=ballamaha'} variant="secondary" size="sm" icon={Briefcase}>
            Ballamaha guryahayga
          </LinkButton>
        ) : null}
      </header>

      {!profile ? (
        <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-gold-soft p-4 text-sm text-gold-deep ring-1 ring-[#f1dfb5] sm:flex-row sm:items-center sm:justify-between">
          <p className="leading-relaxed">
            Ballamaha aad codsatay <strong>isla browser-kan</strong> ayaa halkan ku muuqda. Si aad u aragto xaaladda oo dhan oo aad ugu soo noqoto aad akoon u gasho, gal akoonkaaga.
          </p>
          <LinkButton to="/akoon" variant="outline" size="sm" icon={ShieldCheck} className="shrink-0">Gal akoonkaaga</LinkButton>
        </div>
      ) : null}

      <div className="scrollbar-none -mx-4 mt-6 overflow-x-auto px-4 md:mx-0 md:px-0">
        <Segmented<Tab>
          label="Xaaladda"
          value={tab}
          onChange={setTab}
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

      <section className="mt-6 space-y-3">
        {error ? (
          <EmptyState icon={CalendarX} title="Xogta lama soo rari karo" description={error} />
        ) : items === null ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title={items.length === 0 ? 'Weli ballan ma codsan' : 'Ballan lama helin'}
            description={items.length === 0 ? 'Marka aad codsato inaad aragto hanti, halkan ayay ka muuqan doonaan.' : 'Dooro xaalad kale si aad u aragto.'}
            action={items.length === 0 ? <LinkButton to="/guryaha" variant="primary">Eeg guryaha</LinkButton> : null}
          />
        ) : (
          filtered.map((a) => <AppointmentCard key={a.id} a={a} />)
        )}
      </section>
    </div>
  );
}

function AppointmentCard({ a }: { a: Appointment }) {
  return (
    <article className="card fade-in flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <AppointmentPill status={a.status} />
          {a.customerId === null ? <Pill tone="gold">Browser-kan kaliya</Pill> : null}
          <span className="text-xs text-muted">Codsaday {formatDateSo(a.createdAt.slice(0, 10))}</span>
        </div>
        {a.listingId ? (
          <Link to={`/hanti/${a.listingId}`} className="block truncate text-base font-semibold hover:text-brand-700">
            {a.listingTitle ?? 'Hanti aan jirin'}
          </Link>
        ) : null}
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
          <span className="flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden />{formatDateSo(a.requestedDate)}</span>
          <span className="flex items-center gap-1.5"><Clock className="size-4" aria-hidden />{a.requestedTime}</span>
          {a.listingNeighborhood ? <span className="flex items-center gap-1.5"><MapPin className="size-4" aria-hidden />{a.listingNeighborhood}</span> : null}
        </p>
        {a.message ? (
          <p className="flex items-start gap-2 rounded-xl bg-surface px-3 py-2 text-sm text-ink/80">
            <MessageSquareText className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
            <span>{a.message}</span>
          </p>
        ) : null}
        {a.adminNote ? <p className="text-xs text-muted">Fiiro admin: {a.adminNote}</p> : null}
      </div>
      <div className="text-xs text-muted sm:text-right">
        <p className="font-medium text-ink/70">{APPOINTMENT_STATUS_LABEL[a.status]}</p>
      </div>
    </article>
  );
}
