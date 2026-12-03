import { useCallback, useState } from 'react';

const read = (key, fallback, isValid) => {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const value = JSON.parse(raw);
    return isValid(value) ? value : fallback;
  } catch {
    return fallback;
  }
};

const useStoredState = (key, fallback, isValid = () => true) => {
  const [value, setValue] = useState(() => read(key, fallback, isValid));

  const update = useCallback(
    (next) => {
      setValue(next);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
      }
    },
    [key],
  );

  return [value, update];
};

export default useStoredState;
