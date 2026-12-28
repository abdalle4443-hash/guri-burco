// Public, browser-safe configuration only.
// NEVER put the Supabase service_role key here. Only the anon (public) key is used.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

/** GURI requires a real Supabase project. When false, the app shows a setup screen. */
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const APP_NAME = 'GURI';
export const APP_TAGLINE = 'Guryaha Iyo Dhulka';

/** GURI launches in Burco only. Add more cities in the `cities` table later. */
export const ACTIVE_CITY = {
  id: 'c0000000-0000-4000-8000-000000000001',
  slug: 'burco',
  name: 'Burco',
  region: 'Togdheer',
  country: 'Soomaaliya',
  center: [9.5238, 45.5361] as [number, number],
};

export const PHOTO_BUCKET = 'listing-photos';
export const MAX_PHOTOS = 12;
/** Originals are downscaled to ~1600px JPEG before preview/upload, so accept big camera files. */
export const MAX_PHOTO_BYTES = 25 * 1024 * 1024;
