import { useState, type FormEvent } from 'react';
import { CalendarCheck, CheckCircle2, Send } from 'lucide-react';
import { Button, Field, Input, Select, Textarea } from './ui';
import { createAppointment } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { TIME_SLOTS } from '../lib/constants';
import { formatDateSo, friendlyError, todayIso } from '../lib/format';
import type { Listing } from '../lib/types';

const PHONE_RE = /^\+?[0-9 ]{6,20}$/;

export function AppointmentForm({ listing }: { listing: Listing }) {
  const { profile } = useAuth();
  const toast = useToast();
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('10:00');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ date: string; time: string } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = 'Geli magacaaga oo buuxa.';
    if (!PHONE_RE.test(phone.trim())) next.phone = 'Geli lambar telefoon sax ah (tusaale: +252 61 000 0000).';
    if (!date) next.date = 'Dooro taariikh.';
    else if (date < todayIso()) next.date = 'Taariikhda ma noqon karto mid hore.';
    if (!time) next.time = 'Dooro waqti.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      await createAppointment(
        { listingId: listing.id, fullName, phone, requestedDate: date, requestedTime: time, message },
        profile,
      );
      setDone({ date, time });
      toast.show('Ballanka waa la diiwaangeliyay.', 'success');
    } catch (err) {
      toast.show(friendlyError(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="fade-in rounded-2xl bg-brand-50 p-5 text-center ring-1 ring-brand-100">
        <CheckCircle2 className="mx-auto size-10 text-brand-600" aria-hidden />
        <h3 className="mt-3 text-base font-semibold text-brand-800">Codsigaaga waa la diray</h3>
        <p className="mt-1 text-sm leading-relaxed text-ink/75">
          Wakiilka ayaa kula soo xiriiri doona {formatDateSo(done.date)}, {done.time}. Ballanka waxaa xaqiijin doona admin-ka GURI.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-center">
          {profile ? (
            <a href="#/ballamo" className="inline-flex h-10 items-center justify-center rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">
              Ballamahayga
            </a>
          ) : null}
          <button type="button" onClick={() => setDone(null)} className="h-10 rounded-xl px-4 text-sm font-semibold text-brand-700 hover:bg-white">
            Codsi kale
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Magacaaga" htmlFor="ap-name" error={errors.fullName}>
        <Input id="ap-name" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Magaca oo buuxa" maxLength={80} />
      </Field>
      <Field label="Lambarka telefoonka" htmlFor="ap-phone" error={errors.phone}>
        <Input id="ap-phone" type="tel" autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+252 61 000 0000" maxLength={20} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Taariikhda" htmlFor="ap-date" error={errors.date}>
          <Input id="ap-date" type="date" min={todayIso()} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Waqtiga" htmlFor="ap-time" error={errors.time}>
          <Select id="ap-time" value={time} onChange={(e) => setTime(e.target.value)}>
            {TIME_SLOTS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Fariin dheeraad ah" htmlFor="ap-msg" hint="Ikhtiyaari">
        <Textarea id="ap-msg" rows={3} maxLength={500} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Tusaale: Waxaan jeclaan lahaa in aan aragto hantida habeenka..." />
      </Field>
      <Button type="submit" size="lg" full loading={submitting} icon={CalendarCheck} iconRight={Send}>
        Dir codsiga
      </Button>
      <p className="text-center text-xs text-muted">Macluumaadkaaga waxaa kaliya u arki doona wakiilka iyo admin-ka.</p>
    </form>
  );
}
