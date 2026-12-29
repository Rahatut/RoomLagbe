import { useEffect, useState } from 'react';
import { searchPlaces } from '../lib/geo';

/** Debounced OpenStreetMap search; queries under 3 characters return nothing. */
export function usePlaceSearch(query) {
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const term = query.trim();
    setResults([]);
    if (term.length < 3) {
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    setSearching(true);
    const timeoutId = setTimeout(async () => {
      try {
        setResults(await searchPlaces(term, { signal: controller.signal }));
      } catch {
        // Aborted or unavailable: leave the list empty
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 400);

    return () => {
      controller.abort();
      clearTimeout(timeoutId);
    };
  }, [query]);

  return { results, searching };
}
