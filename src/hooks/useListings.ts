import { useCallback, useEffect, useState } from 'react';
import { getPublicListings } from '../lib/api';
import type { Listing } from '../lib/types';

/** Loads public (approved, available) listings. Refetches on focus and when the page is revisited. */
export function usePublicListings() {
  const [listings, setListings] = useState<Listing[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    getPublicListings()
      .then((rows) => !cancelled && setListings(rows))
      .catch((e: unknown) => !cancelled && setError(e instanceof Error ? e.message : 'Cilad ayaa dhacday.'));
    return () => {
      cancelled = true;
    };
  }, [tick]);

  return { listings, error, reload };
}
