import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'libratrack-theme';
const ThemeContext = createContext(null);

function systemPrefersDark() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-color-scheme: dark)').matches);
}

function initialMode() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
  } catch { /* storage may be unavailable */ }
  return 'system';
}

export function ThemeProvider({ children }) {
  const [mode, setModeState] = useState(initialMode);
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  const theme = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode;

  // Apply the resolved theme before React paints any children.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!media) return undefined;
    const onChange = (event) => setSystemDark(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  // Only explicit user choices are persisted. "system" removes the preference
  // so OS changes continue to be honoured on every visit.
  const setMode = useCallback((next) => {
    const value = next === 'light' || next === 'dark' ? next : 'system';
    setModeState(value);
    try {
      if (value === 'system') localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, value);
    } catch { /* storage may be unavailable */ }
  }, []);

  const setTheme = useCallback((next) => setMode(next), [setMode]);
  const toggleTheme = useCallback(() => setMode(theme === 'dark' ? 'light' : 'dark'), [theme, setMode]);

  const value = useMemo(() => ({
    theme, mode, setTheme, setMode, toggleTheme, isDark: theme === 'dark',
  }), [theme, mode, setTheme, setMode, toggleTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used inside ThemeProvider');
  return context;
}
