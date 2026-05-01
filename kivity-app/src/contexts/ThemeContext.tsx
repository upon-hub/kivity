import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';

type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeContextType {
  darkMode: boolean;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  darkMode: false,
  themeMode: 'light',
  setThemeMode: () => {},
  toggleTheme: () => {},
});

export const useThemeContext = () => useContext(ThemeContext);

/* Reads the OS / browser preference */
function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('themeMode');
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    // Migrate legacy boolean flag
    const legacy = localStorage.getItem('darkMode');
    if (legacy === 'true') return 'dark';
    return 'light';
  });

  const [systemDark, setSystemDark] = useState(getSystemPrefersDark);

  // Listen for OS-level theme changes
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Persist preference
  useEffect(() => {
    localStorage.setItem('themeMode', themeMode);
    // Keep legacy key in sync for any code that reads it directly
    localStorage.setItem('darkMode', String(themeMode === 'dark' || (themeMode === 'system' && systemDark)));
  }, [themeMode, systemDark]);

  const darkMode = themeMode === 'dark' || (themeMode === 'system' && systemDark);

  const setThemeMode = (mode: ThemeMode) => setThemeModeState(mode);

  // Cycles: light → dark → system → light
  const toggleTheme = () => {
    setThemeModeState(prev => {
      if (prev === 'light') return 'dark';
      if (prev === 'dark') return 'system';
      return 'light';
    });
  };

  const value = useMemo(
    () => ({ darkMode, themeMode, setThemeMode, toggleTheme }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [darkMode, themeMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export default ThemeContext;
