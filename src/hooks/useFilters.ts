import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DEFAULT_FILTERS, filtersFromParams, filtersToParams, type Filters } from '../lib/filters';

/** Filters live in the URL (shareable, survives reloads and back navigation). */
export function useFilters() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => filtersFromParams(params), [params]);

  const setFilters = useCallback(
    (patch: Partial<Filters> | ((f: Filters) => Filters)) => {
      setParams(
        (prev) => {
          const current = filtersFromParams(prev);
          const next = typeof patch === 'function' ? patch(current) : { ...current, ...patch };
          return filtersToParams(next);
        },
        { replace: true },
      );
    },
    [setParams],
  );

  const reset = useCallback(() => setParams(filtersToParams(DEFAULT_FILTERS), { replace: true }), [setParams]);

  return { filters, setFilters, reset };
}
