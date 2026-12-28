import { NavLink, Link } from 'react-router-dom';
import { CalendarCheck, Heart, House, LayoutDashboard, Map as MapIcon, ShieldCheck, UserRound } from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '../lib/auth';
import { cn } from '../utils/cn';
import { initials } from '../lib/format';
import { NotificationsMenu } from './NotificationsMenu';
import { LinkButton } from './ui';

const LINKS = [
  { to: '/', label: 'Khariidad', icon: MapIcon, end: true },
  { to: '/guryaha', label: 'Guryaha', icon: House, end: false },
  { to: '/kaydsan', label: 'Kaydsan', icon: Heart, end: false },
  { to: '/ballamo', label: 'Ballamo', icon: CalendarCheck, end: false },
];

export function DesktopHeader() {
  const { profile } = useAuth();
  const canManage = profile && (profile.role === 'agent' || profile.role === 'admin') && !profile.isSuspended;
  const isAdmin = profile?.role === 'admin' && !profile.isSuspended;

  return (
    <header className="sticky top-0 z-40 hidden h-[72px] border-b border-line/80 bg-white/85 backdrop-blur-xl md:block">
      <div className="mx-auto flex h-full max-w-7xl items-center gap-8 px-8">
        <Logo showTagline />
        <nav aria-label="Menu-ga weyn" className="flex items-center gap-1 rounded-full bg-black/[0.03] p-1">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) =>
                cn(
                  'flex h-9 items-center gap-2 rounded-full px-4 text-sm font-medium transition',
                  isActive ? 'bg-white text-brand-700 shadow-sm' : 'text-muted hover:text-ink',
                )
              }
            >
              <l.icon className="size-4" aria-hidden />
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2.5">
          {canManage ? (
            <LinkButton to="/maamul" variant="secondary" size="sm" icon={LayoutDashboard}>
              Maamulka
            </LinkButton>
          ) : null}
          {isAdmin ? (
            <LinkButton to="/admin" variant="outline" size="sm" icon={ShieldCheck}>
              Maamul sare
            </LinkButton>
          ) : null}
          <NotificationsMenu />
          <Link
            to="/akoon"
            className="flex h-10 items-center gap-2 rounded-full bg-white pl-1 pr-3.5 text-sm font-medium shadow-[0_4px_14px_-8px_rgba(20,30,25,0.45)] ring-1 ring-black/5 transition hover:ring-brand-200"
          >
            {profile ? (
              <span className="grid size-8 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">
                {initials(profile.fullName || profile.email)}
              </span>
            ) : (
              <span className="grid size-8 place-items-center rounded-full bg-brand-50 text-brand-700">
                <UserRound className="size-4" aria-hidden />
              </span>
            )}
            {profile ? (profile.fullName.split(' ')[0] || 'Akoon') : 'Gal'}
          </Link>
        </div>
      </div>
    </header>
  );
}

export function MobileTopBar() {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line/70 bg-white/90 px-4 backdrop-blur-xl md:hidden">
      <Logo compact />
      <NotificationsMenu />
    </header>
  );
}
