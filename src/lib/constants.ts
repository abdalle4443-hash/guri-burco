import {
  Droplets,
  Zap,
  Wifi,
  Car,
  Fence,
  Sofa,
  CookingPot,
  AirVent,
  type LucideIcon,
} from 'lucide-react';
import type {
  Amenity,
  AppointmentStatus,
  AvailabilityStatus,
  Category,
  ModerationStatus,
  ReportStatus,
  UserRole,
} from './types';

export const CATEGORY_LABEL: Record<Category, string> = {
  house: 'Guri',
  apartment: 'Apartment',
  land: 'Dhul',
  hotel: 'Hudheel',
  room: 'Hal qol',
};

export const CATEGORY_ORDER: Category[] = ['house', 'apartment', 'land', 'hotel', 'room'];

export const AMENITIES: { key: Amenity; label: string; icon: LucideIcon }[] = [
  { key: 'biyo', label: 'Biyo', icon: Droplets },
  { key: 'koronto', label: 'Koronto', icon: Zap },
  { key: 'internet', label: 'Internet', icon: Wifi },
  { key: 'baarkin', label: 'Baarkin', icon: Car },
  { key: 'darbi', label: 'Darbi leh', icon: Fence },
  { key: 'qalabaysan', label: 'Qalabaysan', icon: Sofa },
  { key: 'qalab_jikada', label: 'Qalab jikada', icon: CookingPot },
  { key: 'hawo', label: 'Hawo qaboojiye', icon: AirVent },
];

export const NEIGHBORHOODS = [
  'Bartamaha Magaalada',
  'Xaafadda Galbeed',
  'Xaafadda Bari',
  'Xaafadda Koonfur',
  'Dhinaca Waqooyi',
];

export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  pending: 'Sugaya',
  approved: 'La ansixiyay',
  completed: 'Waa dhammaatay',
  rejected: 'La diiday',
};

export const MODERATION_LABEL: Record<ModerationStatus, string> = {
  pending: 'Sugaya xaqiijin',
  approved: 'La daabacay',
  rejected: 'La diiday',
};

export const AVAILABILITY_LABEL: Record<AvailabilityStatus, string> = {
  available: 'Diyaar u ah',
  rented: 'La kireeyay',
  sold: 'La iibiyay',
};

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  open: 'Furan',
  resolved: 'La xalliyay',
  dismissed: 'La iska indhoolay',
};

export const ROLE_LABEL: Record<UserRole, string> = {
  user: 'Isticmaale',
  agent: 'Wakiil',
  admin: 'Maamule',
};

export const TIME_SLOTS = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00',
  '16:30', '17:00', '17:30',
];

export const MONTHS_SO = [
  'Janaayo', 'Febraayo', 'Maarso', 'Abriil', 'Maajo', 'Juun',
  'Luulyo', 'Agoosto', 'Sebtembar', 'Oktoobar', 'Nofembar', 'Disembar',
];
