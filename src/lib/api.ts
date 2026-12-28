// Single data-access layer for the whole app. GURI talks ONLY to Supabase;
// there is no local fallback data. Security is enforced by Row Level Security
// in Postgres; the checks in this file are only for good UX.
import { ACTIVE_CITY, PHOTO_BUCKET } from './config';
import { compressImage } from './image';
import { publicPhotoUrl, supabase } from './supabase';
import type {
  Appointment,
  AppointmentInput,
  AppointmentStatus,
  AvailabilityStatus,
  Listing,
  ListingInput,
  ListingPhoto,
  ModerationStatus,
  Profile,
  Report,
  ReportStatus,
  UserRole,
} from './types';

type Row = Record<string, any>;

const OWN_LISTING_SELECT =
  '*, listing_photos(id, url, storage_path, sort_order), agent:profiles!agent_id(full_name, whatsapp, avatar_url, is_verified, rating), city:cities(name)';

function requireSupabase() {
  if (!supabase) throw new Error('Supabase lama xidhin.');
  return supabase;
}

function toPhotoUrl(p: Row): string {
  return p.url || publicPhotoUrl(p.storage_path);
}

function mapPublicListing(row: Row): Listing {
  const photos: ListingPhoto[] = (row.photos ?? []).map((p: Row) => ({ id: p.id, url: toPhotoUrl(p) }));
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    listingType: row.listing_type,
    category: row.category,
    price: row.price_usd,
    neighborhood: row.neighborhood,
    cityName: row.city_name ?? ACTIVE_CITY.name,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    sizeM2: row.size_m2,
    parkingInfo: row.parking_info ?? '',
    amenities: row.amenities ?? [],
    photos,
    isVerifiedListing: !!row.is_verified_listing,
    moderationStatus: 'approved',
    availabilityStatus: 'available',
    reviewNote: null,
    agent: {
      id: row.agent_id ?? null,
      name: row.agent_name ?? 'Wakiil',
      whatsapp: row.agent_whatsapp ?? null,
      avatarUrl: row.agent_avatar_url ?? null,
      verified: !!row.agent_verified,
      rating: row.agent_rating ?? null,
    },
    createdAt: row.created_at,
    publishedAt: row.published_at ?? null,
  };
}

function mapOwnListing(row: Row): Listing {
  const photos: ListingPhoto[] = [...(row.listing_photos ?? [])]
    .sort((a: Row, b: Row) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((p: Row) => ({ id: p.id, url: toPhotoUrl(p) }));
  const agentProfile = row.agent as Row | null;
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    listingType: row.listing_type,
    category: row.category,
    price: row.price_usd,
    neighborhood: row.neighborhood,
    cityName: row.city?.name ?? ACTIVE_CITY.name,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    sizeM2: row.size_m2,
    parkingInfo: row.parking_info ?? '',
    amenities: row.amenities ?? [],
    photos,
    isVerifiedListing: !!row.is_verified_listing,
    moderationStatus: row.moderation_status as ModerationStatus,
    availabilityStatus: row.availability_status as AvailabilityStatus,
    reviewNote: row.review_note ?? null,
    agent: row.agent_id
      ? {
          id: row.agent_id,
          name: agentProfile?.full_name || row.contact_name || 'Wakiil',
          whatsapp: agentProfile?.whatsapp ?? row.contact_whatsapp ?? null,
          avatarUrl: agentProfile?.avatar_url ?? null,
          verified: !!agentProfile?.is_verified,
          rating: agentProfile?.rating ?? null,
        }
      : row.contact_name
        ? { id: null, name: row.contact_name, whatsapp: row.contact_whatsapp, avatarUrl: null, verified: false, rating: null }
        : null,
    createdAt: row.created_at,
    publishedAt: row.published_at ?? null,
  };
}

export function mapProfile(row: Row): Profile {
  return {
    id: row.id,
    email: row.email ?? '',
    fullName: row.full_name ?? '',
    phone: row.phone ?? null,
    whatsapp: row.whatsapp ?? null,
    avatarUrl: row.avatar_url ?? null,
    role: row.role as UserRole,
    agentRequested: !!row.agent_requested,
    isVerified: !!row.is_verified,
    isSuspended: !!row.is_suspended,
    rating: row.rating ?? null,
    createdAt: row.created_at,
  };
}

function toDbFields(input: ListingInput): Row {
  return {
    title: input.title.trim(),
    description: input.description.trim(),
    listing_type: input.listingType,
    category: input.category,
    price_usd: Math.round(input.price),
    neighborhood: input.neighborhood,
    latitude: input.latitude,
    longitude: input.longitude,
    bedrooms: input.bedrooms,
    bathrooms: input.bathrooms,
    size_m2: Math.round(input.sizeM2),
    parking_info: input.parkingInfo.trim(),
    amenities: input.amenities,
  };
}

async function uploadPhoto(file: File, ownerId: string, listingId: string, index: number): Promise<string> {
  const client = requireSupabase();
  // Already-light JPEGs (native picker / prepared) upload as-is: re-decoding
  // in the WebView is exactly what white-screens low-RAM phones.
  const blob =
    file.type === 'image/jpeg' && file.size <= 700_000 ? file : await compressImage(file);
  const path = `${ownerId}/${listingId}/${Date.now()}-${index}.jpg`;
  const { error } = await client.storage.from(PHOTO_BUCKET).upload(path, blob, {
    contentType: 'image/jpeg',
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw error;
  return path;
}

// ============================================================ public reads
export async function getPublicListings(): Promise<Listing[]> {
  const { data, error } = await requireSupabase()
    .from('public_listings')
    .select('*')
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(300);
  if (error) throw error;
  return (data ?? []).map(mapPublicListing);
}

export async function getListing(id: string, viewer: Profile | null): Promise<Listing | null> {
  const client = requireSupabase();
  const pub = await client.from('public_listings').select('*').eq('id', id).maybeSingle();
  if (pub.error) throw pub.error;
  if (pub.data) return mapPublicListing(pub.data);
  if (!viewer) return null;
  // Owners and admins can open their own unpublished listings (RLS enforces this).
  const own = await client.from('listings').select(OWN_LISTING_SELECT).eq('id', id).maybeSingle();
  if (own.error) throw own.error;
  return own.data ? mapOwnListing(own.data) : null;
}

// ============================================================ agent / admin listings
export async function listManageableListings(_viewer: Profile): Promise<Listing[]> {
  const { data, error } = await requireSupabase()
    .from('listings')
    .select(OWN_LISTING_SELECT)
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data ?? []).map(mapOwnListing);
}

export async function createListing(input: ListingInput, files: File[], owner: Profile): Promise<Listing> {
  const client = requireSupabase();
  const id = crypto.randomUUID();
  const { error } = await client.from('listings').insert({
    id,
    city_id: ACTIVE_CITY.id,
    agent_id: owner.id,
    ...toDbFields(input),
  });
  if (error) throw error;

  const uploadErrors: string[] = [];
  for (let i = 0; i < files.length; i++) {
    try {
      const path = await uploadPhoto(files[i], owner.id, id, i);
      const { error: photoErr } = await client.from('listing_photos').insert({
        listing_id: id,
        storage_path: path,
        sort_order: i,
      });
      if (photoErr) throw photoErr;
    } catch (e) {
      uploadErrors.push(e instanceof Error ? e.message : String(e));
    }
  }
  const saved = await client.from('listings').select(OWN_LISTING_SELECT).eq('id', id).single();
  if (saved.error) throw saved.error;
  const listing = mapOwnListing(saved.data);
  if (uploadErrors.length) {
    throw Object.assign(new Error(`Hantida waa la keydiyay, laakiin ${uploadErrors.length} sawir ma soo gelin.`), { listing });
  }
  return listing;
}

export async function updateListing(
  id: string,
  input: ListingInput,
  changes: { newFiles: File[]; removedPhotoIds: string[] },
  actor: Profile,
): Promise<Listing> {
  const client = requireSupabase();
  const { error } = await client.from('listings').update(toDbFields(input)).eq('id', id);
  if (error) throw error;

  if (changes.removedPhotoIds.length) {
    const { data: rows } = await client.from('listing_photos').select('id, storage_path').in('id', changes.removedPhotoIds);
    const paths = (rows ?? []).map((r) => r.storage_path).filter(Boolean) as string[];
    if (paths.length) await client.storage.from(PHOTO_BUCKET).remove(paths);
    const { error: delErr } = await client.from('listing_photos').delete().in('id', changes.removedPhotoIds);
    if (delErr) throw delErr;
  }

  const { data: existing } = await client.from('listing_photos').select('sort_order').eq('listing_id', id);
  let nextOrder = Math.max(-1, ...(existing ?? []).map((r) => r.sort_order ?? 0)) + 1;
  for (let i = 0; i < changes.newFiles.length; i++) {
    const path = await uploadPhoto(changes.newFiles[i], actor.id, id, i);
    const { error: photoErr } = await client.from('listing_photos').insert({ listing_id: id, storage_path: path, sort_order: nextOrder++ });
    if (photoErr) throw photoErr;
  }

  const saved = await client.from('listings').select(OWN_LISTING_SELECT).eq('id', id).single();
  if (saved.error) throw saved.error;
  return mapOwnListing(saved.data);
}

export async function setModeration(id: string, status: ModerationStatus, note: string | null): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('listings')
    .update({ moderation_status: status, review_note: note })
    .eq('id', id);
  if (error) throw error;
}

export async function setListingVerified(id: string, verified: boolean): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('listings').update({ is_verified_listing: verified }).eq('id', id);
  if (error) throw error;
}

export async function setAvailability(id: string, status: AvailabilityStatus): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('listings').update({ availability_status: status }).eq('id', id);
  if (error) throw error;
}

export async function deleteListing(id: string): Promise<void> {
  const client = requireSupabase();
  const { data: rows } = await client.from('listing_photos').select('storage_path').eq('listing_id', id);
  const paths = (rows ?? []).map((r) => r.storage_path).filter(Boolean) as string[];
  if (paths.length) await client.storage.from(PHOTO_BUCKET).remove(paths);
  const { error } = await client.from('listings').delete().eq('id', id);
  if (error) throw error;
}

// ============================================================ appointments
// Guests (not logged in) can still request a viewing. Their request is stored in
// Supabase and remembered in THIS browser so the Ballamo page can show it. A guest
// cannot read rows back (by design of RLS), so the page says so instead of
// inventing a status.
const GUEST_APPT_KEY = 'guri-guest-appointments-v1';

function readGuestAppointments(): Appointment[] {
  try {
    const raw = localStorage.getItem(GUEST_APPT_KEY);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(arr) ? (arr as Appointment[]) : [];
  } catch {
    return [];
  }
}

function rememberGuestAppointment(appt: Appointment) {
  const next = [appt, ...readGuestAppointments().filter((a) => a.id !== appt.id)].slice(0, 50);
  localStorage.setItem(GUEST_APPT_KEY, JSON.stringify(next));
}

export async function createAppointment(input: AppointmentInput, customer: Profile | null): Promise<Appointment> {
  const client = requireSupabase();
  const id = crypto.randomUUID();
  const { error } = await client.from('appointments').insert({
    id,
    listing_id: input.listingId,
    customer_id: customer?.id ?? null,
    full_name: input.fullName.trim(),
    phone: input.phone.trim(),
    requested_date: input.requestedDate,
    requested_time: input.requestedTime,
    message: input.message?.trim() || null,
  });
  if (error) throw error;
  const appt: Appointment = {
    id,
    listingId: input.listingId,
    listingTitle: null,
    listingNeighborhood: null,
    customerId: customer?.id ?? null,
    fullName: input.fullName.trim(),
    phone: input.phone.trim(),
    requestedDate: input.requestedDate,
    requestedTime: input.requestedTime,
    message: input.message?.trim() || null,
    status: 'pending',
    adminNote: null,
    createdAt: new Date().toISOString(),
  };
  if (!customer) rememberGuestAppointment(appt);
  return appt;
}

export async function listAppointments(viewer: Profile | null): Promise<Appointment[]> {
  if (!viewer) {
    // Guest: only what this browser submitted (RLS does not let guests read rows back).
    return readGuestAppointments();
  }
  const client = requireSupabase();
  const { data, error } = await client
    .from('appointments')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw error;
  const rows = data ?? [];
  const ids = Array.from(new Set(rows.map((r) => r.listing_id as string)));
  const titles = new Map<string, { title: string; neighborhood: string }>();
  if (ids.length) {
    const [pub, own] = await Promise.all([
      client.from('public_listings').select('id, title, neighborhood').in('id', ids),
      client.from('listings').select('id, title, neighborhood').in('id', ids),
    ]);
    for (const r of [...(pub.data ?? []), ...(own.data ?? [])]) {
      titles.set(r.id, { title: r.title, neighborhood: r.neighborhood });
    }
  }
  return rows.map((r) => ({
    id: r.id,
    listingId: r.listing_id,
    listingTitle: titles.get(r.listing_id)?.title ?? null,
    listingNeighborhood: titles.get(r.listing_id)?.neighborhood ?? null,
    customerId: r.customer_id ?? null,
    fullName: r.full_name,
    phone: r.phone,
    requestedDate: r.requested_date,
    requestedTime: String(r.requested_time).slice(0, 5),
    message: r.message ?? null,
    status: r.status as AppointmentStatus,
    adminNote: r.admin_note ?? null,
    createdAt: r.created_at,
  }));
}

export async function setAppointmentStatus(id: string, status: AppointmentStatus, note: string | null): Promise<void> {
  const { error } = await requireSupabase().from('appointments').update({ status, admin_note: note }).eq('id', id);
  if (error) throw error;
}

// ============================================================ reports
export async function createReport(listingId: string, reason: string, details: string, reporter: Profile): Promise<void> {
  const { error } = await requireSupabase().from('reports').insert({
    listing_id: listingId,
    reporter_id: reporter.id,
    reason,
    details: details.trim() || null,
  });
  if (error) throw error;
}

export async function listReports(): Promise<Report[]> {
  const { data, error } = await requireSupabase()
    .from('reports')
    .select('*, listing:listings(title)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r) => ({
    id: r.id,
    listingId: r.listing_id,
    listingTitle: r.listing?.title ?? null,
    reason: r.reason,
    details: r.details ?? null,
    status: r.status as ReportStatus,
    createdAt: r.created_at,
  }));
}

export async function setReportStatus(id: string, status: ReportStatus): Promise<void> {
  const { error } = await requireSupabase().from('reports').update({ status }).eq('id', id);
  if (error) throw error;
}

// ============================================================ profiles / admin users
export async function listUsers(): Promise<Profile[]> {
  const { data, error } = await requireSupabase().from('profiles').select('*').order('created_at', { ascending: false }).limit(500);
  if (error) throw error;
  return (data ?? []).map(mapProfile);
}

export async function updateUserFlags(
  id: string,
  patch: { role?: UserRole; isVerified?: boolean; isSuspended?: boolean; agentRequested?: boolean },
): Promise<void> {
  const dbPatch: Row = {};
  if (patch.role !== undefined) dbPatch.role = patch.role;
  if (patch.isVerified !== undefined) dbPatch.is_verified = patch.isVerified;
  if (patch.isSuspended !== undefined) dbPatch.is_suspended = patch.isSuspended;
  if (patch.agentRequested !== undefined) dbPatch.agent_requested = patch.agentRequested;
  if (patch.role && patch.role !== 'user') dbPatch.agent_requested = false;
  const { error } = await requireSupabase().from('profiles').update(dbPatch).eq('id', id);
  if (error) throw error;
}

export async function updateOwnProfile(
  id: string,
  patch: { fullName?: string; phone?: string | null; whatsapp?: string | null; agentRequested?: boolean },
): Promise<Profile> {
  const dbPatch: Row = {};
  if (patch.fullName !== undefined) dbPatch.full_name = patch.fullName.trim();
  if (patch.phone !== undefined) dbPatch.phone = patch.phone || null;
  if (patch.whatsapp !== undefined) dbPatch.whatsapp = patch.whatsapp || null;
  if (patch.agentRequested !== undefined) dbPatch.agent_requested = patch.agentRequested;
  const { data, error } = await requireSupabase().from('profiles').update(dbPatch).eq('id', id).select('*').single();
  if (error) throw error;
  return mapProfile(data);
}

// ============================================================ favorites
export async function fetchFavoriteIds(userId: string): Promise<string[]> {
  const { data, error } = await requireSupabase().from('favorites').select('listing_id').eq('user_id', userId);
  if (error) throw error;
  return (data ?? []).map((r) => r.listing_id as string);
}

export async function addFavorite(userId: string, listingId: string): Promise<void> {
  const { error } = await requireSupabase().from('favorites').upsert({ user_id: userId, listing_id: listingId });
  if (error) throw error;
}

export async function removeFavorite(userId: string, listingId: string): Promise<void> {
  const { error } = await requireSupabase().from('favorites').delete().eq('user_id', userId).eq('listing_id', listingId);
  if (error) throw error;
}

