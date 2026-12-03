import { useEffect, useState } from 'react';
import { MIN_QUERY_LENGTH, searchPlaces } from '../services/locationService';

const useCitySuggestions = (query, { delay = 300, limit = 5 } = {}) => {
  const trimmed = query.trim();
  const enabled = trimmed.length >= MIN_QUERY_LENGTH;
  const [result, setResult] = useState({ query: '', places: [], error: null });

  useEffect(() => {
    if (!enabled) return undefined;

    const controller = new AbortController();
    const settle = (places, error) => {
      if (!controller.signal.aborted) setResult({ query: trimmed, places, error });
    };
    const timer = setTimeout(() => {
      searchPlaces(trimmed, { limit, signal: controller.signal }).then(
        (places) => settle(places, null),
        (error) => settle([], error.message),
      );
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, enabled, delay, limit]);

  const loading = enabled && result.query !== trimmed;
  return {
    suggestions: enabled ? result.places : [],
    loading,
    error: enabled && !loading ? result.error : null,
  };
};

export default useCitySuggestions;
