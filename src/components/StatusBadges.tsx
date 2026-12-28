import { BadgeCheck, ShieldCheck } from 'lucide-react';
import { Pill } from './ui';
import { APPOINTMENT_STATUS_LABEL, AVAILABILITY_LABEL, MODERATION_LABEL, REPORT_STATUS_LABEL } from '../lib/constants';
import type { AppointmentStatus, AvailabilityStatus, ModerationStatus, ReportStatus } from '../lib/types';

/** Only shown for admin-verified listings ("La xaqiijiyay"). */
export function VerifiedListingTag({ className }: { className?: string }) {
  return (
    <Pill tone="brand" icon={ShieldCheck} className={className}>
      La xaqiijiyay
    </Pill>
  );
}

/** Agent badge: rendered ONLY when the admin has verified the agent. */
export function VerifiedAgentBadge({ verified, className }: { verified: boolean; className?: string }) {
  if (!verified) return null;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-semibold text-brand-600 ${className ?? ''}`} title="Wakiil la xaqiijiyay">
      <BadgeCheck className="size-4" aria-hidden />
      Wakiil la xaqiijiyay
    </span>
  );
}

const MOD_TONE: Record<ModerationStatus, 'amber' | 'brand' | 'red'> = {
  pending: 'amber',
  approved: 'brand',
  rejected: 'red',
};

export function ModerationPill({ status }: { status: ModerationStatus }) {
  return <Pill tone={MOD_TONE[status]}>{MODERATION_LABEL[status]}</Pill>;
}

const AVAIL_TONE: Record<AvailabilityStatus, 'brand' | 'blue' | 'gray'> = {
  available: 'brand',
  rented: 'blue',
  sold: 'gray',
};

export function AvailabilityPill({ status }: { status: AvailabilityStatus }) {
  return <Pill tone={AVAIL_TONE[status]}>{AVAILABILITY_LABEL[status]}</Pill>;
}

const APPT_TONE: Record<AppointmentStatus, 'amber' | 'brand' | 'gray' | 'red'> = {
  pending: 'amber',
  approved: 'brand',
  completed: 'gray',
  rejected: 'red',
};

export function AppointmentPill({ status }: { status: AppointmentStatus }) {
  return <Pill tone={APPT_TONE[status]}>{APPOINTMENT_STATUS_LABEL[status]}</Pill>;
}

const REPORT_TONE: Record<ReportStatus, 'amber' | 'brand' | 'gray'> = {
  open: 'amber',
  resolved: 'brand',
  dismissed: 'gray',
};

export function ReportPill({ status }: { status: ReportStatus }) {
  return <Pill tone={REPORT_TONE[status]}>{REPORT_STATUS_LABEL[status]}</Pill>;
}
