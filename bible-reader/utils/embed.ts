// Embed mode + postMessage bridge for hosting the reader inside the church app (iframe on the same origin).
// URL: /bible/?embed=1&ref=PSA.23&version=kjv&theme=dark&lang=en
import { BOOKS } from './bibleText';
import type { BibleBook } from '../types';

/** OSIS book ids in the same order as BOOKS (Genesis..Revelation). */
export const OSIS = ['GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA','1KI','2KI','1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO','ECC','SNG','ISA','JER','LAM','EZK','DAN','HOS','JOL','AMO','OBA','JON','MIC','NAM','HAB','ZEP','HAG','ZEC','MAL','MAT','MRK','LUK','JHN','ACT','ROM','1CO','2CO','GAL','EPH','PHP','COL','1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAS','1PE','2PE','1JN','2JN','3JN','JUD','REV'];

export interface EmbedParams { on: boolean; ref: string; version: string; theme: string; lang: string; }

export const embedParams = (): EmbedParams => {
  try {
    const q = new URLSearchParams(window.location.search);
    return {
      on: q.get('embed') === '1' || window.self !== window.top,
      ref: q.get('ref') || '',
      version: q.get('version') || '',
      theme: q.get('theme') || '',
      lang: q.get('lang') || '',
    };
  } catch { return { on: false, ref: '', version: '', theme: '', lang: '' }; }
};

const normName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Parses 'PSA.23', 'JHN.3.16', '1JN.4.16-21', 'Psalm 23:1' or a full book name into book/chapter/verse. */
export const parseRef = (ref: string, books: BibleBook[] = []): { book: string; chapter: number; verse: number } | null => {
  if (!ref) return null;
  let bookPart = ''; let chapter = 1; let verse = 1;
  const clean = ref.trim().replace(/\s*[-–]\s*\d+$/, '');
  if (clean.includes('.')) {
    const [b, c, v] = clean.split('.');
    bookPart = b; chapter = Number(c) || 1; verse = Number(v) || 1;
  } else {
    const m = clean.match(/^(.+?)[\s.]*(\d+)(?::(\d+))?$/);
    if (!m) { bookPart = clean; } else { bookPart = m[1]; chapter = Number(m[2]) || 1; verse = Number(m[3]) || 1; }
  }
  const upper = bookPart.toUpperCase();
  const oi = OSIS.indexOf(upper);
  if (oi >= 0) return { book: BOOKS[oi], chapter, verse };
  const key = normName(bookPart);
  const byName = BOOKS.find(b => normName(b) === key) || (books.length ? books.find(b => normName(b.name) === key)?.name : undefined);
  if (byName) return { book: byName, chapter, verse };
  const prefix = BOOKS.find(b => normName(b).startsWith(key) && key.length > 2);
  return prefix ? { book: prefix, chapter, verse } : null;
};

/** 'PSA.23' or 'PSA.23.1' for the host app (sermon chips, plan links, session storage). */
export const osisRef = (book: string, chapter: number, verse?: number): string => {
  const i = BOOKS.indexOf(book);
  const code = i >= 0 ? OSIS[i] : book.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return verse && verse > 1 ? `${code}.${chapter}.${verse}` : `${code}.${chapter}`;
};

/** Sends a message to the hosting church app (same origin only; no-op when opened standalone). */
export const postToHost = (msg: Record<string, unknown>) => {
  try {
    if (window.parent && window.parent !== window) window.parent.postMessage(msg, window.location.origin);
  } catch { /* ignore */ }
};
