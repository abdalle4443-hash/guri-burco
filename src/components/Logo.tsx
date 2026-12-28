import { Link } from 'react-router-dom';

export function LogoMark({ className = 'size-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <rect width="40" height="40" rx="12" fill="#0B6B4F" />
      <path d="M9.5 19.2 20 10.4l10.5 8.8" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13.6 18.2V29.6h12.8V18.2" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" />
      <rect x="18.2" y="22.6" width="3.6" height="7" rx="1.2" fill="#D9A441" />
      <circle cx="26.6" cy="14.6" r="1.8" fill="#D9A441" />
    </svg>
  );
}

export function Logo({ to = '/', showTagline = false, compact = false }: { to?: string; showTagline?: boolean; compact?: boolean }) {
  return (
    <Link to={to} className="group inline-flex items-center gap-2.5 rounded-xl" aria-label="GURI — Bogga hore">
      <LogoMark className={compact ? 'size-9' : 'size-10'} />
      <span className="flex flex-col leading-none">
        <span className={`font-extrabold tracking-[0.14em] text-brand-700 ${compact ? 'text-[17px]' : 'text-lg'}`}>GURI</span>
        {showTagline && <span className="mt-1 text-[11px] font-medium text-muted">Guryaha Iyo Dhulka</span>}
      </span>
    </Link>
  );
}
