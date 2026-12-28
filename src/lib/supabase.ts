import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from './config';

/**
 * Browser Supabase client (anon key only — protected by Row Level Security).
 * `null` when env vars are missing, in which case the app shows a setup screen.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : null;

export function publicPhotoUrl(path: string): string {
  if (!supabase) return '';
  return supabase.storage.from('listing-photos').getPublicUrl(path).data.publicUrl;
}
