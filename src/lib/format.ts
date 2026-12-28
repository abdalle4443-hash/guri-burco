import { MONTHS_SO } from './constants';
import type { Listing } from './types';

const usd = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function formatUsd(amount: number): string {
  return `$${usd.format(amount)}`;
}

/** Rent: "$350 / bil". Sale: "$18,000". */
export function formatListingPrice(listing: Pick<Listing, 'price' | 'listingType'>): string {
  return listing.listingType === 'rent'
    ? `${formatUsd(listing.price)} / bil`
    : formatUsd(listing.price);
}

/** Compact marker label: "$350/bil" or "$18k". */
export function formatMarkerPrice(listing: Pick<Listing, 'price' | 'listingType'>): string {
  const short =
    listing.price >= 1000 ? `$${(listing.price / 1000).toFixed(listing.price % 1000 === 0 ? 0 : 1)}k` : formatUsd(listing.price);
  return listing.listingType === 'rent' ? `${short}/bil` : short;
}

export function formatSize(m2: number): string {
  return `${usd.format(m2)} m²`;
}

/** "12 Juun 2026" */
export function formatDateSo(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${MONTHS_SO[m - 1]} ${y}`;
}

export function formatDateTimeSo(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${date.getDate()} ${MONTHS_SO[date.getMonth()]} ${date.getFullYear()}, ${hh}:${mm}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'G';
  return (parts[0][0] + (parts[1]?.[0] ?? '')).toUpperCase();
}

export function todayIso(): string {
  const d = new Date();
  const tz = new Date(d.getTime() + d.getTimezoneOffset() * 60000 + 3 * 3600000);
  return `${tz.getFullYear()}-${String(tz.getMonth() + 1).padStart(2, '0')}-${String(tz.getDate()).padStart(2, '0')}`;
}

/** Converts raw Supabase/Postgres errors into friendly Somali messages. */
export function friendlyError(err: unknown): string {
  const msg = err instanceof Error ? err.message : typeof err === 'string' ? err : (err as { message?: string })?.message ?? '';
  const lower = msg.toLowerCase();
  if (lower.includes('invalid login credentials')) return 'Email ama password-ka waa khalad.';
  if (lower.includes('email not confirmed')) return 'Fadlan xaqiiji email-kaaga kahor intaadan galin.';
  if (lower.includes('already registered') || lower.includes('already been registered')) return 'Email-kan horey ayaa loo diiwaangaliyay.';
  if (lower.includes('password should be at least')) return 'Password-ku waa inuu ahaadaa ugu yaraan 6 xaraf.';
  if (lower.includes('row-level security') || lower.includes('permission denied') || lower.includes('42501'))
    return 'Ma haysid oggolaansho aad ficilkan ku samayso.';
  if (lower.includes('failed to fetch') || lower.includes('network')) return 'Xiriirka internetka ma shaqeynayo. Isku day mar kale.';
  if (lower.includes('rate limit') || lower.includes('too many')) return 'Isku-dayo badan. Sug daqiiqad, kadibna isku day mar kale.';
  return msg || 'Cilad ayaa dhacday. Fadlan isku day mar kale.';
}
