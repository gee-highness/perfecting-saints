
import { useState, useEffect, useCallback, useRef } from 'react';
import { availableThemes } from '../themes';
import { Theme } from '../types';

export const useTheme = (): [Theme, (theme: Theme) => void] => {
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window !== 'undefined') {
      const storedThemeId = localStorage.getItem('theme_id');
      const foundTheme = availableThemes.find(t => t.id === storedThemeId);
      if (foundTheme) {
        return foundTheme;
      }
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const defaultThemeId = prefersDark ? 'dark-paper' : 'light-paper';
      return availableThemes.find(t => t.id === defaultThemeId) || availableThemes[0];
    }
    return availableThemes[0];
  });
  const initialLogSent = useRef(false);

  const applyTheme = useCallback((selectedTheme: Theme) => {
    const root = document.documentElement;
    
    // Apply base class for Tailwind (dark mode)
    if (selectedTheme.base === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    // Apply specific color variables
    Object.entries(selectedTheme.colors).forEach(([key, value]) => {
        root.style.setProperty(key, value);
    });
    
    localStorage.setItem('theme_id', selectedTheme.id);
    setTheme(selectedTheme);
  }, []);

  useEffect(() => {
    applyTheme(theme);
    if (!initialLogSent.current && (window as any).logToInitialLoader) {
      (window as any).logToInitialLoader(`Applying theme: ${theme.name}`);
      initialLogSent.current = true;
    }
  }, [theme, applyTheme]);

  return [theme, applyTheme];
};
