import { NavLink } from 'react-router-dom';
import { CalendarCheck, Heart, House, Map as MapIcon, UserRound } from 'lucide-react';
import { cn } from '../utils/cn';

const ITEMS = [
  { to: '/', label: 'Khariidad', icon: MapIcon, end: true },
  { to: '/guryaha', label: 'Guryaha', icon: House, end: false },
  { to: '/kaydsan', label: 'Kaydsan', icon: Heart, end: false },
  { to: '/ballamo', label: 'Ballamo', icon: CalendarCheck, end: false },
  { to: '/akoon', label: 'Akoon', icon: UserRound, end: false },
];

export function BottomNav() {
  return (
    <nav
      aria-label="Menu-ga hoose"
      className="fixed inset-x-0 bottom-0 z-[1200] border-t border-line/80 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-nav backdrop-blur-xl md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5 px-2">
        {ITEMS.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'group relative flex h-[68px] flex-col items-center justify-center gap-1 text-[11px] font-medium transition',
                  isActive ? 'text-brand-700' : 'text-muted hover:text-ink',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive ? <span className="absolute top-0 h-1 w-10 rounded-b-full bg-brand-600" aria-hidden /> : null}
                  <span
                    className={cn(
                      'grid h-8 w-14 place-items-center rounded-full transition-all duration-300',
                      isActive ? 'bg-brand-600 text-white shadow-[0_8px_16px_-8px_rgba(11,107,79,0.9)]' : 'bg-transparent group-hover:bg-black/[0.03]',
                    )}
                  >
                    <item.icon className="size-[20px]" strokeWidth={isActive ? 2.2 : 1.9} aria-hidden />
                  </span>
                  <span className={cn(isActive && 'font-semibold')}>{item.label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
