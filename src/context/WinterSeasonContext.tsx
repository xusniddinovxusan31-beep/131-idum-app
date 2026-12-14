import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface WinterSeasonContextValue {
  uid: string | null;
  newYearMode: boolean;
  snowEnabled: boolean;
  setNewYearMode: (next: boolean) => void;
  toggleNewYearMode: () => void;
  setSnowEnabled: (next: boolean) => void;
  toggleSnowEnabled: () => void;
}

const NY_MODE_PREFIX = '131idum_ny_mode:';
const NY_SNOW_PREFIX = '131idum_ny_snow:';

function getScopeKey(uid: string | null): string {
  return uid && uid.trim() ? uid.trim() : 'guest';
}

function readUserBoolean(prefix: string, uid: string | null, fallback: boolean): boolean {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(`${prefix}${getScopeKey(uid)}`);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // Ignore storage read errors
  }
  return fallback;
}

function writeUserBoolean(prefix: string, uid: string | null, value: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${prefix}${getScopeKey(uid)}`, String(value));
  } catch {
    // Ignore storage write errors
  }
}

function readInitialSnowDefault(uid: string | null): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(`${NY_SNOW_PREFIX}${getScopeKey(uid)}`);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
  } catch {
    // Ignore errors
  }
  return true;
}

const WinterSeasonContext = createContext<WinterSeasonContextValue | null>(null);

export const WinterSeasonProvider: React.FC<{
  uid: string | null;
  children: React.ReactNode;
}> = ({ uid, children }) => {
  const [newYearMode, setNewYearModeState] = useState<boolean>(() =>
    readUserBoolean(NY_MODE_PREFIX, uid, true)
  );
  const [snowEnabled, setSnowEnabledState] = useState<boolean>(() =>
    readInitialSnowDefault(uid)
  );

  // Reload independent user preferences whenever signed-in account changes
  useEffect(() => {
    setNewYearModeState(readUserBoolean(NY_MODE_PREFIX, uid, true));
    setSnowEnabledState(readInitialSnowDefault(uid));
  }, [uid]);

  // Reflect active New Year season attribute on <html> for global CSS hooks
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.setAttribute('data-new-year', newYearMode ? 'on' : 'off');
  }, [newYearMode]);

  const setNewYearMode = useCallback(
    (next: boolean) => {
      setNewYearModeState(next);
      writeUserBoolean(NY_MODE_PREFIX, uid, next);
    },
    [uid]
  );

  const toggleNewYearMode = useCallback(() => {
    setNewYearModeState((prev) => {
      const next = !prev;
      writeUserBoolean(NY_MODE_PREFIX, uid, next);
      return next;
    });
  }, [uid]);

  const setSnowEnabled = useCallback(
    (next: boolean) => {
      setSnowEnabledState(next);
      writeUserBoolean(NY_SNOW_PREFIX, uid, next);
    },
    [uid]
  );

  const toggleSnowEnabled = useCallback(() => {
    setSnowEnabledState((prev) => {
      const next = !prev;
      writeUserBoolean(NY_SNOW_PREFIX, uid, next);
      return next;
    });
  }, [uid]);

  return (
    <WinterSeasonContext.Provider
      value={{
        uid,
        newYearMode,
        snowEnabled,
        setNewYearMode,
        toggleNewYearMode,
        setSnowEnabled,
        toggleSnowEnabled,
      }}
    >
      {children}
    </WinterSeasonContext.Provider>
  );
};

export function useWinterSeason(): WinterSeasonContextValue {
  const ctx = useContext(WinterSeasonContext);
  if (!ctx) {
    throw new Error('useWinterSeason must be used inside WinterSeasonProvider');
  }
  return ctx;
}
