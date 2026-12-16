'use client';

import { createContext, useContext, useEffect, useRef, useState } from 'react';

const THEME_STORAGE_KEY = 'freshcart-theme';
const ThemeContext = createContext(null);

function readStoredTheme() {
  if (typeof window === 'undefined') return null;
  const stored = window.localStorage?.getItem(THEME_STORAGE_KEY);
  if (stored === 'light' || stored === 'dark') {
    return stored;
  }
  const prefersDark =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  return prefersDark ? 'dark' : null;
}

export function ThemeProvider({ children, defaultTheme }) {
  const [theme, setTheme] = useState(() => defaultTheme || 'light');
  const hasInitializedRef = useRef(false);

  useEffect(() => {
    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      if (!defaultTheme) {
        const saved = readStoredTheme();
        if (saved && saved !== theme) {
          setTheme(saved);
          document.documentElement.setAttribute('data-theme', saved);
          return;
        }
      }
    }

    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage?.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, [defaultTheme, theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  const [fallbackTheme, setFallbackTheme] = useState(() =>
    typeof document !== 'undefined'
      ? document.documentElement.getAttribute('data-theme') || 'light'
      : 'light'
  );

  if (ctx) {
    return ctx;
  }

  return {
    theme: fallbackTheme,
    setTheme: (next) => {
      document.documentElement.setAttribute('data-theme', next);
      setFallbackTheme(next);
    },
    toggleTheme: () => {
      setFallbackTheme((prev) => {
        const next = prev === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        return next;
      });
    },
  };
}
