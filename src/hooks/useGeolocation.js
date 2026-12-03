import { useCallback, useEffect, useState } from 'react';
import { detectLocation } from '../services/locationService';

const useGeolocation = () => {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ location: null, error: null, attempt: -1 });

  useEffect(() => {
    let cancelled = false;
    detectLocation().then(
      (location) => !cancelled && setState({ location, error: null, attempt }),
      (error) => !cancelled && setState((prev) => ({ location: prev.location, error: error.message, attempt })),
    );
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const locate = useCallback(() => setAttempt((n) => n + 1), []);

  const loading = state.attempt !== attempt;
  return {
    location: state.location,
    error: loading ? null : state.error,
    loading,
    locate,
  };
};

export default useGeolocation;
