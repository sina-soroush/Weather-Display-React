import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';

export const THEME_STORAGE_KEY = 'weather-display:theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

const THEME_COLORS = { light: '#EBECF0', dark: '#2B2F37' };

const isTheme = (value) => value === 'light' || value === 'dark';

const darkQuery = () => (typeof window.matchMedia === 'function' ? window.matchMedia(DARK_QUERY) : null);

const getSystemTheme = () => (darkQuery()?.matches ? 'dark' : 'light');

const readOverride = () => {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
};

const writeOverride = (value) => {
  try {
    if (value) window.localStorage.setItem(THEME_STORAGE_KEY, value);
    else window.localStorage.removeItem(THEME_STORAGE_KEY);
  } catch {
  }
};

export const applyTheme = (theme) => {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
};

const useTheme = () => {
  const [systemTheme, setSystemTheme] = useState(getSystemTheme);
  const [override, setOverride] = useState(readOverride);
  const theme = override ?? systemTheme;

  useEffect(() => {
    const query = darkQuery();
    if (!query) return undefined;
    const onChange = (event) => setSystemTheme(event.matches ? 'dark' : 'light');
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useLayoutEffect(() => applyTheme(theme), [theme]);

  const setTheme = useCallback((next) => {
    const nextOverride = next === getSystemTheme() ? null : next;
    writeOverride(nextOverride);
    flushSync(() => setOverride(nextOverride));
    applyTheme(next);
  }, []);

  return { theme, setTheme, followsSystem: override === null };
};

export default useTheme;
