import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight, BadgeCheck, CalendarCheck, Eye, EyeOff, Heart, KeyRound, LayoutDashboard, LogOut, Mail, MessageCircle, PlusCircle, ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { supabase } from '../lib/supabase';
import { friendlyError, initials } from '../lib/format';
import { ROLE_LABEL } from '../lib/constants';
import { Logo, LogoMark } from '../components/Logo';
import { Button, Field, Input, LinkButton, Pill, Modal } from '../components/ui';
import { cn } from '../utils/cn';
import { APP_VERSION, readLastError } from '../lib/errorLog';

const PHONE_RE = /^\+?[0-9 ]{6,20}$/;
const WA_RE = /^\+?[0-9]{7,15}$/;

export default function AccountPage() {
  const { pathname } = useLocation();
  const { profile, loading, recoveryMode } = useAuth();
  const isReset = pathname.startsWith('/akoon/reset');

  if (loading) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-sm text-muted">
        <span className="skeleton mx-auto block h-10 w-40 rounded-xl" />
      </div>
    );
  }

  if (isReset || recoveryMode) return <ResetPanel />;
  if (!profile) return <AuthPanel />;
  return <ProfilePanel />;
}

// ============================================================ logged out
type Mode = 'login' | 'register' | 'forgot';

function AuthPanel() {
  const [mode, setMode] = useState<Mode>('login');

  return (
    <div className="mx-auto grid min-h-[calc(100dvh-140px)] max-w-5xl items-center gap-10 px-4 py-10 md:grid-cols-2 md:px-8 md:py-16">
      <aside className="hidden md:block">
        <Logo showTagline />
        <h1 className="mt-10 text-4xl font-bold leading-[1.15]">Ku soo dhawoow <span className="text-brand-600">GURI</span></h1>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">
          Hel guri, apartment, dhul, hudheel ama qol Burco ku taal. Kaydi guryaha aad jeceshahay, codso ballan, oo la xiriir wakiilka adigoo isticmaalaya WhatsApp.
        </p>
        <ul className="mt-8 space-y-3 text-sm">
          {['Kaydi guryaha aad jeceshahay', 'Codso ballan oo arag xaaladdiisa', 'Wakiil ahaan hantidaada ku daabac'].map((t) => (
            <li key={t} className="flex items-center gap-3">
              <span className="grid size-6 place-items-center rounded-full bg-brand-100 text-brand-700"><BadgeCheck className="size-4" aria-hidden /></span>
              {t}
            </li>
          ))}
        </ul>
      </aside>

      <section className="card mx-auto w-full max-w-md p-6 md:p-8">
        <div className="mb-6 flex items-center gap-3 md:hidden">
          <LogoMark className="size-10" />
          <div>
            <p className="font-extrabold tracking-[0.14em] text-brand-700">GURI</p>
            <p className="text-xs text-muted">Guryaha Iyo Dhulka</p>
          </div>
        </div>

        {mode !== 'forgot' ? (
          <div role="tablist" className="mb-6 grid grid-cols-2 rounded-xl bg-black/[0.04] p-1">
            {(['login', 'register'] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={cn('h-10 rounded-lg text-sm font-semibold transition', mode === m ? 'bg-white text-brand-700 shadow-sm' : 'text-muted hover:text-ink')}
              >
                {m === 'login' ? 'Gal' : 'Diiwaan gali'}
              </button>
            ))}
          </div>
        ) : null}

        {mode === 'login' ? <LoginForm onForgot={() => setMode('forgot')} /> : null}
        {mode === 'register' ? <RegisterForm /> : null}
        {mode === 'forgot' ? <ForgotForm onBack={() => setMode('login')} /> : null}
      </section>
    </div>
  );
}

function LoginForm({ onForgot }: { onForgot: () => void }) {
  const { signIn } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Geli email sax ah.');
    if (password.length < 6) return setError('Password-ku waa inuu ahaadaa ugu yaraan 6 xaraf.');
    setBusy(true);
    try {
      await signIn(email, password);
      toast.show('Si guul leh ayaad u gashay.', 'success');
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Email" htmlFor="li-email">
        <Input id="li-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="magacaaga@email.com" />
      </Field>
      <Field label="Password" htmlFor="li-pass">
        <div className="relative">
          <Input id="li-pass" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="pr-11" />
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Qari password' : 'Muuji password'} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted hover:text-ink">
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </Field>
      {error ? <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</p> : null}
      <Button type="submit" full size="lg" loading={busy} icon={ArrowRight}>Gal</Button>
      <button type="button" onClick={onForgot} className="w-full text-center text-sm font-semibold text-brand-700 hover:underline">
        Furaha ma illowday?
      </button>
    </form>
  );
}

function RegisterForm() {
  const { signUp } = useAuth();
  const toast = useToast();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [agent, setAgent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = 'Geli magacaaga.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Geli email sax ah.';
    if (phone && !PHONE_RE.test(phone.trim())) next.phone = 'Lambarka telefoonka ma saxna.';
    if (password.length < 6) next.password = 'Password-ku waa inuu ahaadaa ugu yaraan 6 xaraf.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const res = await signUp({ email, password, fullName, phone, agentRequested: agent });
      if (res.needsConfirmation) setSent(true);
      else toast.show('Akoonkaaga waa la sameeyay.', 'success');
    } catch (err) {
      toast.show(friendlyError(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="fade-in space-y-3 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600"><Mail className="size-7" aria-hidden /></span>
        <h2 className="text-lg font-semibold">Eeg email-kaaga</h2>
        <p className="text-sm leading-relaxed text-muted">Waxaan kuu dirnay link xaqiijin ah. Riix linka si aad akoonkaaga u firfircoonaysiiso, kadibna gal.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Magacaaga" htmlFor="rg-name" error={errors.fullName}>
        <Input id="rg-name" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={80} />
      </Field>
      <Field label="Email" htmlFor="rg-email" error={errors.email}>
        <Input id="rg-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Field label="Lambarka telefoonka" htmlFor="rg-phone" error={errors.phone} hint="Ikhtiyaari">
        <Input id="rg-phone" type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+252 61 000 0000" />
      </Field>
      <Field label="Password" htmlFor="rg-pass" error={errors.password} hint="Ugu yaraan 6 xaraf">
        <Input id="rg-pass" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3.5 transition hover:border-brand-200">
        <input type="checkbox" checked={agent} onChange={(e) => setAgent(e.target.checked)} className="mt-0.5 size-4 accent-[#0B6B4F]" />
        <span className="text-sm">
          <span className="font-semibold">Waxaan rabaa inaan noqdo wakiil</span>
          <span className="block text-xs text-muted">Admin ayaa eegi doona codsigaaga ka hor intaan hanti ku daabacin.</span>
        </span>
      </label>
      <Button type="submit" full size="lg" loading={busy}>Samee akoon</Button>
      <p className="text-center text-xs leading-relaxed text-muted">
        Markaad diiwaangeliso waxaad aqbashaa <Link to="/shuruudaha" className="font-semibold text-brand-700 hover:underline">shuruudaha adeegga</Link> iyo <Link to="/asturnaanta" className="font-semibold text-brand-700 hover:underline">siyaasadda xogta</Link>.
      </p>
    </form>
  );
}

function ForgotForm({ onBack }: { onBack: () => void }) {
  const { requestPasswordReset } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return toast.show('Geli email sax ah.', 'error');
    setBusy(true);
    try {
      await requestPasswordReset(email);
      setDone(true);
    } catch (err) {
      toast.show(friendlyError(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Dib u deji furaha</h2>
        <p className="mt-1 text-sm text-muted">Geli email-ka akoonkaaga. Waxaan kuu diri doonaa link lagu dejinayo password cusub.</p>
      </div>
      {done ? (
        <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800">Haddii email-kaasi jiro, link dib-u-dejin ah ayaa la diray. Eeg inbox-kaaga.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Email" htmlFor="fg-email">
            <Input id="fg-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Button type="submit" full loading={busy} icon={KeyRound}>Dir linka</Button>
        </form>
      )}
      <button type="button" onClick={onBack} className="w-full text-center text-sm font-semibold text-brand-700 hover:underline">
        Dib u noqo galitaanka
      </button>
    </div>
  );
}

// ============================================================ password reset (from email link)
function ResetPanel() {
  const { completePasswordReset, userId, recoveryMode } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(recoveryMode);

  // Supabase may deliver the PKCE `code` in the query string or inside the hash router path.
  useEffect(() => {
    if (!supabase || ready) return;
    const fromSearch = new URLSearchParams(window.location.search).get('code');
    const fromHash = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('code');
    const code = fromSearch ?? fromHash;
    if (code) {
      supabase.auth
        .exchangeCodeForSession(code)
        .then(({ error: err }) => {
          if (err) setError('Linkigan waa dhacay ama waa dhamaaday. Dib u codso.');
          else setReady(true);
        });
    } else {
      const t = window.setTimeout(() => setError((e) => e ?? 'Link-ka dib-u-dejinta ma saxna ama waa dhamaaday.'), 1500);
      return () => window.clearTimeout(t);
    }
  }, [ready]);

  useEffect(() => {
    if (userId && recoveryMode) setReady(true);
  }, [userId, recoveryMode]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return setError('Password-ku waa inuu ahaadaa ugu yaraan 6 xaraf.');
    if (password !== confirm) return setError('Passwords-ku isma eka.');
    setBusy(true);
    setError(null);
    try {
      await completePasswordReset(password);
      toast.show('Password-kaaga waa la beddelay.', 'success');
      navigate('/akoon', { replace: true });
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 md:py-20">
      <section className="card p-6 md:p-8">
        <span className="mb-4 grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-600"><KeyRound className="size-6" aria-hidden /></span>
        <h1 className="text-xl font-bold">Password cusub</h1>
        <p className="mt-1 text-sm text-muted">Geli password cusub oo ammaan ah.</p>
        {ready ? (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <Field label="Password cusub" htmlFor="rs-pass"><Input id="rs-pass" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
            <Field label="Ku celi password-ka" htmlFor="rs-confirm"><Input id="rs-confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></Field>
            {error ? <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</p> : null}
            <Button type="submit" full size="lg" loading={busy}>Beddel password-ka</Button>
          </form>
        ) : error ? (
          <div className="mt-6 space-y-4">
            <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</p>
            <Link to="/akoon" className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand-600 font-semibold text-white">Dib u noqo</Link>
          </div>
        ) : (
          <div className="mt-6 flex items-center gap-3 text-sm text-muted"><span className="skeleton h-9 w-full rounded-xl" /></div>
        )}
      </section>
    </div>
  );
}

// ============================================================ logged in
function ProfilePanel() {
  const { profile, updateProfileDetails, requestAgentStatus, signOut } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(profile?.fullName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [whatsapp, setWhatsapp] = useState(profile?.whatsapp ?? '');
  const [saving, setSaving] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [confirmOut, setConfirmOut] = useState(false);
  const [err, setErr] = useState<Record<string, string>>({});

  useEffect(() => {
    setName(profile?.fullName ?? '');
    setPhone(profile?.phone ?? '');
    setWhatsapp(profile?.whatsapp ?? '');
  }, [profile]);

  if (!profile) return null;
  const isStaff = profile.role === 'agent' || profile.role === 'admin';

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Geli magacaaga.';
    if (phone && !PHONE_RE.test(phone.trim())) next.phone = 'Lambarka telefoonka ma saxna.';
    const waClean = whatsapp.replace(/[\s-]/g, '');
    if (waClean && !WA_RE.test(waClean)) next.whatsapp = 'WhatsApp: lambar sax ah oo country code leh (tusaale 252 63 123 4567).';
    setErr(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      await updateProfileDetails({ fullName: name, phone, whatsapp: waClean });
      toast.show('Macluumaadkaaga waa la cusboonaysiiyay.', 'success');
    } catch (e2) {
      toast.show(friendlyError(e2), 'error');
    } finally {
      setSaving(false);
    }
  };

  const requestAgent = async () => {
    setRequesting(true);
    try {
      await requestAgentStatus();
      toast.show('Codsigaaga waa la diray. Admin ayaa eegi doona.', 'success');
    } catch (e2) {
      toast.show(friendlyError(e2), 'error');
    } finally {
      setRequesting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 pb-10 pt-5 md:px-8 md:pt-10">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">Akoonkaaga</p>
        <h1 className="mt-1 text-[28px] font-bold md:text-4xl">Akoon</h1>
      </header>

      {profile.isSuspended ? (
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700 ring-1 ring-red-100">
          Akoonkaaga waa la joojiyay. Fadlan la xiriir maamulka GURI.
        </p>
      ) : null}

      <section className="card flex flex-col gap-5 p-5 sm:flex-row sm:items-center md:p-6">
        <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-xl font-bold text-white">
          {initials(profile.fullName || profile.email)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-lg font-semibold">{profile.fullName || 'Isticmaale'}</h2>
            <Pill tone={profile.role === 'admin' ? 'dark' : profile.role === 'agent' ? 'brand' : 'gray'}>{ROLE_LABEL[profile.role]}</Pill>
            {profile.role === 'agent' && profile.isVerified ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600"><BadgeCheck className="size-4" aria-hidden />Wakiil la xaqiijiyay</span>
            ) : null}
          </div>
          <p className="truncate text-sm text-muted">{profile.email}</p>
        </div>
        <Button variant="outline" icon={LogOut} onClick={() => setConfirmOut(true)} className="sm:self-start">
          Ka bax
        </Button>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="card p-5 md:p-6">
          <h3 className="mb-4 text-base font-semibold">Macluumaadkaaga</h3>
          <form onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
            <Field label="Magacaaga" htmlFor="pf-name" error={err.name} className="sm:col-span-2">
              <Input id="pf-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
            </Field>
            <Field label="Lambarka telefoonka" htmlFor="pf-phone" error={err.phone}>
              <Input id="pf-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+252 61 000 0000" />
            </Field>
            <Field label="Lambarka WhatsApp" htmlFor="pf-wa" error={err.whatsapp} hint="Wakiilyada: lambarkan ayaa lagu furi doonaa WhatsApp-ka hantidooda.">
              <Input id="pf-wa" type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="252 63 123 4567" />
            </Field>
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" loading={saving}>Keydi</Button>
            </div>
          </form>
        </section>

        <div className="space-y-4">
          <section className="card p-5">
            <h3 className="mb-3 text-base font-semibold">Wakiil ahaan</h3>
            {isStaff ? (
              <p className="text-sm leading-relaxed text-muted">Waxaad awood u leedahay inaad hanti ku daabacdo dashboard-ka wakiilka.</p>
            ) : profile.agentRequested ? (
              <p className="flex items-start gap-2 rounded-xl bg-gold-soft px-3.5 py-3 text-sm text-gold-deep"><ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />Codsigaaga wuu sugayaa. Admin ayaa xaqiijin doona.</p>
            ) : (
              <>
                <p className="mb-3 text-sm leading-relaxed text-muted">Ma rabtaa inaad hantidaada ku daabacdo GURI? Codso inaad noqoto wakiil.</p>
                <Button variant="secondary" full loading={requesting} onClick={requestAgent}>Codso inaad noqoto wakiil</Button>
              </>
            )}
          </section>

          {isStaff && !profile.isSuspended ? (
            <LinkButton to="/maamul?tab=soo-geli" icon={PlusCircle} size="lg" full className="h-14 rounded-2xl text-base">
              Guri soo geli
            </LinkButton>
          ) : null}

          <section className="card p-2">
            <nav aria-label="Akoonkaaga">
              <ul className="divide-y divide-line">
                <QuickLink to="/kaydsan" icon={Heart} label="Guryaha la kaydsaday" />
                <QuickLink to="/ballamo" icon={CalendarCheck} label="Ballamahayga" />
                {isStaff ? <QuickLink to="/maamul" icon={LayoutDashboard} label="Maamulka wakiilka" /> : null}
                {profile.role === 'admin' ? <QuickLink to="/admin" icon={ShieldCheck} label="Maamulka sare" /> : null}
                <QuickLink to="/guryaha" icon={MessageCircle} label="Guryaha Burco" />
              </ul>
            </nav>
          </section>

        </div>
      </div>

      <footer className="space-y-1 pt-2 text-center text-xs font-medium text-muted">
        <div className="flex flex-wrap justify-center gap-x-5 gap-y-2">
          <Link to="/shuruudaha" className="hover:text-ink hover:underline">Shuruudaha Adeegga</Link>
          <Link to="/asturnaanta" className="hover:text-ink hover:underline">Siyaasadda Asturnaanta</Link>
        </div>
        <p>GURI {APP_VERSION}</p>
        {readLastError() ? (
          <p className="mx-auto max-w-sm break-words text-[11px] text-red-600">
            Khaladkii ugu dambeeyay: {readLastError()?.message}
          </p>
        ) : null}
      </footer>

      <Modal
        open={confirmOut}
        onClose={() => setConfirmOut(false)}
        title="Ma hubtaa inaad ka baxayso?"
        description="Waxaad mar kale gali kartaa email-kaaga iyo password-kaaga."
        size="sm"
        footer={
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setConfirmOut(false)}>Jooji</Button>
            <Button variant="danger" className="flex-1" icon={LogOut} onClick={() => signOut()}>Ka bax</Button>
          </div>
        }
      >
        <div className="h-1" />
      </Modal>
    </div>
  );
}

function QuickLink({ to, icon: Icon, label }: { to: string; icon: typeof Heart; label: string }) {
  return (
    <li>
      <Link to={to} className="group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition hover:bg-black/[0.03]">
        <span className="grid size-9 place-items-center rounded-xl bg-brand-50 text-brand-600"><Icon className="size-[18px]" aria-hidden /></span>
        <span className="flex-1">{label}</span>
        <ArrowRight className="size-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden />
      </Link>
    </li>
  );
}

