import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'dark' | 'light';
export type FontScaleStep = 0 | 1 | 2; // 100%, 112%, 125%

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  fontScale: FontScaleStep;
  cycleFontScale: () => void;
}

const THEME_STORAGE_KEY = 'theme';
const LEGACY_THEME_STORAGE_KEY = '131idum_theme';
const FONT_SCALE_STORAGE_KEY = '131idum_font_scale';

const FONT_SCALE_PERCENTS: Record<FontScaleStep, string> = {
  0: '100%',
  1: '112%',
  2: '125%',
};

function readStoredTheme(): { theme: ThemeMode; isExplicit: boolean } {
  if (typeof window === 'undefined') {
    return { theme: 'dark', isExplicit: false };
  }
  try {
    const saved =
      window.localStorage.getItem(THEME_STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return { theme: saved, isExplicit: true };
    }
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return { theme: 'light', isExplicit: false };
    }
  } catch {
    // Ignore storage/matchMedia access errors
  }
  return { theme: 'dark', isExplicit: false };
}

function readStoredFontScale(): FontScaleStep {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(FONT_SCALE_STORAGE_KEY);
    if (raw === '0' || raw === '1' || raw === '2') {
      return Number(raw) as FontScaleStep;
    }
    // Migrate legacy boolean large-font toggle
    if (window.localStorage.getItem('131idum_large_font') === 'true') {
      return 1;
    }
  } catch {
    // Ignore storage read errors
  }
  return 0;
}

function applyThemeToDocument(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', mode);
  root.classList.toggle('dark', mode === 'dark');
  root.style.colorScheme = mode;
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', mode === 'light' ? '#FAF8F4' : '#07152F');
  }
}

function applyFontScaleToDocument(step: FontScaleStep): void {
  if (typeof document === 'undefined') return;
  document.documentElement.style.fontSize = FONT_SCALE_PERCENTS[step];
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = readStoredTheme();
  const [theme, setThemeState] = useState<ThemeMode>(initial.theme);
  const [hasExplicitTheme, setHasExplicitTheme] = useState<boolean>(initial.isExplicit);
  const [fontScale, setFontScale] = useState<FontScaleStep>(() => readStoredFontScale());

  // Sync DOM attributes whenever theme changes
  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  // Follow OS color scheme changes automatically until user picks manually
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia || hasExplicitTheme) {
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: light)');
    const handleChange = (event: MediaQueryListEvent) => {
      setThemeState(event.matches ? 'light' : 'dark');
    };
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, [hasExplicitTheme]);

  // Sync root font size scale and persist choice
  useEffect(() => {
    applyFontScaleToDocument(fontScale);
    try {
      window.localStorage.setItem(FONT_SCALE_STORAGE_KEY, String(fontScale));
    } catch {
      // Ignore storage write errors
    }
  }, [fontScale]);

  const setTheme = useCallback((next: ThemeMode) => {
    setHasExplicitTheme(true);
    setThemeState(next);
    applyThemeToDocument(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
      window.localStorage.setItem(LEGACY_THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    const next: ThemeMode = theme === 'dark' ? 'light' : 'dark';
    setHasExplicitTheme(true);
    setThemeState(next);
    applyThemeToDocument(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
      window.localStorage.setItem(LEGACY_THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  const cycleFontScale = useCallback(() => {
    setFontScale((prev) => ((prev + 1) % 3) as FontScaleStep);
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        fontScale,
        cycleFontScale,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
