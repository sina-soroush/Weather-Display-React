import { useCallback, useEffect, useState } from 'react';
import { getWeather } from '../services/weatherService';

const useWeather = (place, units) => {
  const latitude = place?.latitude;
  const longitude = place?.longitude;
  const hasCoords = Number.isFinite(latitude) && Number.isFinite(longitude);

  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState(null);

  const key = hasCoords ? `${latitude},${longitude},${units},${reloadCount}` : null;

  useEffect(() => {
    if (key === null) return undefined;

    const controller = new AbortController();
    const settle = (data, error) => {
      if (controller.signal.aborted) return;
      setResult((prev) => {
        const keep = error && prev?.latitude === latitude && prev?.longitude === longitude;
        return { key, latitude, longitude, data: keep ? prev.data : data, error };
      });
    };

    getWeather(latitude, longitude, units, { signal: controller.signal }).then(
      (data) => settle(data, null),
      (error) => settle(null, error.message),
    );

    return () => controller.abort();
  }, [key, latitude, longitude, units]);

  const reload = useCallback(() => setReloadCount((n) => n + 1), []);

  const loading = key !== null && result?.key !== key;
  const samePlace = hasCoords && result?.latitude === latitude && result?.longitude === longitude;

  return {
    weather: samePlace ? result.data : null,
    error: !loading && result ? result.error : null,
    loading,
    reload,
  };
};

export default useWeather;
