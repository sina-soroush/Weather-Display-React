import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import useTheme, { THEME_STORAGE_KEY } from './useTheme';

const mockColorScheme = (prefersDark) => {
  const listeners = new Set();
  const darkQuery = {
    get matches() {
      return prefersDark;
    },
    addEventListener: (_type, listener) => listeners.add(listener),
    removeEventListener: (_type, listener) => listeners.delete(listener),
  };
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query) =>
      query === '(prefers-color-scheme: dark)' ? darkQuery : { matches: false, addEventListener() {}, removeEventListener() {} },
    ),
  );
  return {
    change(nextDark) {
      prefersDark = nextDark;
      listeners.forEach((listener) => listener({ matches: nextDark }));
    },
  };
};

afterEach(() => vi.unstubAllGlobals());

describe('useTheme', () => {
  it('follows the browser preference by default', () => {
    mockColorScheme(true);
    const { result } = renderHook(() => useTheme());

    expect(result.current).toMatchObject({ theme: 'dark', followsSystem: true });
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('tracks changes to the browser preference', () => {
    const scheme = mockColorScheme(false);
    const { result } = renderHook(() => useTheme());

    act(() => scheme.change(true));

    expect(result.current.theme).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('remembers a theme the user picks over the browser preference', () => {
    mockColorScheme(true);
    const { result } = renderHook(() => useTheme());

    act(() => result.current.setTheme('light'));

    expect(result.current).toMatchObject({ theme: 'light', followsSystem: false });
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });

  it('goes back to following the browser when the user picks its theme again', () => {
    mockColorScheme(true);
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe('light');

    act(() => result.current.setTheme('dark'));

    expect(result.current).toMatchObject({ theme: 'dark', followsSystem: true });
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('ignores an invalid stored value', () => {
    mockColorScheme(false);
    localStorage.setItem(THEME_STORAGE_KEY, 'sepia');

    const { result } = renderHook(() => useTheme());

    expect(result.current).toMatchObject({ theme: 'light', followsSystem: true });
  });
});
