import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { addFavorite, fetchFavoriteIds, removeFavorite } from './api';
import { useAuth } from './auth';
import { useToast } from './toast';

interface FavoritesValue {
  ids: Set<string>;
  isFavorite: (id: string) => boolean;
  toggle: (id: string) => void;
  ready: boolean;
}

const FavoritesContext = createContext<FavoritesValue | null>(null);

const FAV_KEY = 'guri-favorites-v1';

function localFavoriteIds(): string[] {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    const arr = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function setLocalFavoriteIds(ids: string[]) {
  localStorage.setItem(FAV_KEY, JSON.stringify(Array.from(new Set(ids))));
}

/**
 * Guests keep favorites in localStorage (listing ids only, no fake data).
 * Signed-in users keep them in the Supabase `favorites` table; any guest
 * favorites are migrated to the account on first sign-in.
 */
export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { userId } = useAuth();
  const toast = useToast();
  const [ids, setIds] = useState<string[]>(() => localFavoriteIds());
  const [ready, setReady] = useState(false);
  const useRemote = !!userId;

  useEffect(() => {
    let cancelled = false;
    if (!useRemote || !userId) {
      setIds(localFavoriteIds());
      setReady(true);
      return;
    }
    (async () => {
      try {
        const local = localFavoriteIds();
        const remote = await fetchFavoriteIds(userId);
        const merged = Array.from(new Set([...remote, ...local]));
        for (const id of local) {
          if (!remote.includes(id)) await addFavorite(userId, id).catch(() => undefined);
        }
        if (local.length) setLocalFavoriteIds([]);
        if (!cancelled) setIds(merged);
      } catch {
        if (!cancelled) setIds(localFavoriteIds());
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [useRemote, userId]);

  const toggle = useCallback(
    (id: string) => {
      const isSaved = ids.includes(id);
      const next = isSaved ? ids.filter((x) => x !== id) : [...ids, id];
      setIds(next);
      if (useRemote && userId) {
        const op = isSaved ? removeFavorite(userId, id) : addFavorite(userId, id);
        op.catch(() => {
          setIds((cur) => (isSaved ? [...cur, id] : cur.filter((x) => x !== id)));
          toast.show('Kaydinta lama bedelin. Isku day mar kale.', 'error');
        });
      } else {
        setLocalFavoriteIds(next);
      }
      toast.show(isSaved ? 'Waa laga saaray kaydsan' : 'Waa la kaydiyay', isSaved ? 'default' : 'success');
    },
    [ids, toast, useRemote, userId],
  );

  const value = useMemo<FavoritesValue>(
    () => ({ ids: new Set(ids), isFavorite: (id) => ids.includes(id), toggle, ready }),
    [ids, toggle, ready],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites must be used inside FavoritesProvider');
  return ctx;
}
