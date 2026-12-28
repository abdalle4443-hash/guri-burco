import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { mapProfile, updateOwnProfile } from './api';
import type { Profile } from './types';

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  agentRequested: boolean;
}

interface AuthContextValue {
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  loading: boolean;
  /** True when the user arrived from a password-reset link. */
  recoveryMode: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignUpInput) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  completePasswordReset: (password: string) => Promise<void>;
  updateProfileDetails: (patch: { fullName?: string; phone?: string; whatsapp?: string }) => Promise<void>;
  requestAgentStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchProfile(userId: string): Promise<Profile | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  return data ? mapProfile(data) : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [recoveryMode, setRecoveryMode] = useState(false);

  // ---- bootstrap
  useEffect(() => {
    let cancelled = false;

    if (!supabase) {
      // App.tsx shows the setup screen in this state; nothing to load.
      setLoading(false);
      return;
    }

    const client = supabase;
    const apply = async (session: Session | null) => {
      if (cancelled) return;
      if (!session?.user) {
        setUserId(null);
        setEmail(null);
        setProfile(null);
        return;
      }
      setUserId(session.user.id);
      setEmail(session.user.email ?? null);
      try {
        const p = await fetchProfile(session.user.id);
        if (!cancelled) setProfile(p);
      } catch {
        if (!cancelled) setProfile(null);
      }
    };

    // Never hang on a blank/loading screen if the network stalls after a
    // WebView reload: stop "loading" after 8s; profile fills in when ready.
    const loadingTimeout = window.setTimeout(() => {
      if (!cancelled) setLoading(false);
    }, 8000);
    client.auth.getSession().then(({ data }) => apply(data.session)).finally(() => {
      window.clearTimeout(loadingTimeout);
      if (!cancelled) setLoading(false);
    });

    const { data: sub } = client.auth.onAuthStateChange((event: AuthChangeEvent, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
      // Defer to avoid calling Supabase from inside its own auth callback.
      window.setTimeout(() => void apply(session), 0);
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Re-read the profile when the app returns to the front, so an approval shows.
  useEffect(() => {
    if (!userId) return;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      fetchProfile(userId).then(setProfile).catch(() => {});
    };
    refresh();
    window.addEventListener('hashchange', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('hashchange', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [userId]);

  // ---- actions
  const signIn = useCallback(async (mail: string, password: string) => {
    if (!supabase) throw new Error('Supabase lama xirin. Fadlan marka hore ku xidh README-ga.');
    const { data, error } = await supabase.auth.signInWithPassword({ email: mail.trim(), password });
    if (error) throw error;
    if (data.user) {
      setUserId(data.user.id);
      setEmail(data.user.email ?? null);
      setProfile(await fetchProfile(data.user.id));
    }
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    if (!supabase) throw new Error('Supabase lama xirin. Fadlan marka hore ku xidh README-ga.');
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
          phone: input.phone.trim(),
          agent_requested: input.agentRequested ? 'true' : 'false',
        },
        emailRedirectTo: `${window.location.origin}${window.location.pathname}#/akoon`,
      },
    });
    if (error) throw error;
    return { needsConfirmation: !data.session };
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setProfile(null);
    setUserId(null);
    setEmail(null);
  }, []);

  const requestPasswordReset = useCallback(async (mail: string) => {
    if (!supabase) throw new Error('Furaha dib-u-dejinta wuxuu u baahan yahay Supabase oo la xidhay.');
    const { error } = await supabase.auth.resetPasswordForEmail(mail.trim(), {
      redirectTo: `${window.location.origin}${window.location.pathname}#/akoon/reset`,
    });
    if (error) throw error;
  }, []);

  const completePasswordReset = useCallback(async (password: string) => {
    if (!supabase) throw new Error('Supabase lama xidhin.');
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    setRecoveryMode(false);
  }, []);

  const updateProfileDetails = useCallback(
    async (patch: { fullName?: string; phone?: string; whatsapp?: string }) => {
      if (!userId) throw new Error('Fadlan gal akoonkaaga.');
      const next = await updateOwnProfile(userId, patch);
      setProfile((p) => (p ? { ...p, ...next } : next));
    },
    [userId],
  );

  const requestAgentStatus = useCallback(async () => {
    if (!userId) throw new Error('Fadlan gal akoonkaaga.');
    const next = await updateOwnProfile(userId, { agentRequested: true });
    setProfile((p) => (p ? { ...p, ...next } : next));
  }, [userId]);

  const value = useMemo<AuthContextValue>(
    () => ({
      userId,
      email,
      profile,
      loading,
      recoveryMode,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      completePasswordReset,
      updateProfileDetails,
      requestAgentStatus,
    }),
    [
      userId, email, profile, loading, recoveryMode, signIn, signUp, signOut, requestPasswordReset,
      completePasswordReset, updateProfileDetails, requestAgentStatus,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
