import { useEffect, useState } from 'react';
import { Bell, CalendarCheck } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { listAppointments } from '../lib/api';
import { formatDateSo } from '../lib/format';
import type { Appointment } from '../lib/types';
import { AppointmentPill } from './StatusBadges';
import { EmptyState, Modal } from './ui';
import { Link } from 'react-router-dom';

/** Bell button; opens notifications as a bottom sheet above the map/nav. */
export function NotificationsMenu() {
  const { profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Appointment[] | null>(null);

  useEffect(() => {
    if (!open || !profile) return;
    let cancelled = false;
    listAppointments(profile)
      .then((rows) => !cancelled && setItems(rows.slice(0, 5)))
      .catch(() => !cancelled && setItems([]));
    return () => {
      cancelled = true;
    };
  }, [open, profile]);

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Ogeysiisyada"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="relative grid size-10 min-h-[40px] min-w-[40px] place-items-center rounded-full bg-white text-ink shadow-[0_4px_14px_-8px_rgba(20,30,25,0.45)] ring-1 ring-black/5 transition hover:ring-brand-200 active:scale-[0.98]"
      >
        <Bell className="size-[18px]" aria-hidden />
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Ogeysiisyada" size="sm">
        {!profile ? (
          <p className="text-sm leading-relaxed text-muted">
            <Link to="/akoon" onClick={() => setOpen(false)} className="font-semibold text-brand-700 underline-offset-2 hover:underline">
              Gal akoonkaaga
            </Link>{' '}
            si aad u aragto cusboonaysiinta ballamahaaga.
          </p>
        ) : items === null ? (
          <div className="space-y-2">
            <div className="skeleton h-12" />
            <div className="skeleton h-12" />
          </div>
        ) : items.length === 0 ? (
          <EmptyState icon={CalendarCheck} title="Ogeysiis ma jiro" description="Markaad codsato ballan, halkan ayaad ka arki doontaa xaaladdiisa." className="border-0 bg-transparent px-4 py-6" />
        ) : (
          <ul className="space-y-1">
            {items.map((a) => (
              <li key={a.id}>
                <Link to="/ballamo" onClick={() => setOpen(false)} className="flex min-h-[52px] items-start justify-between gap-3 rounded-xl p-2.5 hover:bg-black/[0.03]">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{a.listingTitle ?? 'Hanti'}</p>
                    <p className="text-xs text-muted">{formatDateSo(a.requestedDate)} · {a.requestedTime}</p>
                  </div>
                  <AppointmentPill status={a.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </div>
  );
}
