import { useState, useEffect, useCallback } from 'react';

export interface ReadingPrefs { lineHeight: number; width: 'narrow' | 'medium' | 'wide'; justify: boolean; redLetter: boolean; strongs: boolean; }
const KEY = 'bible-reader-reading-prefs';
const DEFAULTS: ReadingPrefs = { lineHeight: 1.8, width: 'wide', justify: false, redLetter: true, strongs: true };
const WIDTHS = { narrow: '34rem', medium: '44rem', wide: '56rem' };

/** Reader layout preferences, applied as CSS variables so every verse updates instantly. */
export const useReadingPrefs = (): [ReadingPrefs, (patch: Partial<ReadingPrefs>) => void] => {
  const [prefs, setPrefs] = useState<ReadingPrefs>(() => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return DEFAULTS; } });
  useEffect(() => {
    const r = document.documentElement.style;
    r.setProperty('--reader-line-height', String(prefs.lineHeight));
    r.setProperty('--reader-max-width', WIDTHS[prefs.width]);
    r.setProperty('--reader-text-align', prefs.justify ? 'justify' : 'left');
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* ignore */ }
  }, [prefs]);
  const update = useCallback((patch: Partial<ReadingPrefs>) => setPrefs(p => ({ ...p, ...patch })), []);
  return [prefs, update];
};
