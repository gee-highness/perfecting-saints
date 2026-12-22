import { BOOKS } from './bibleText';

export interface ParsedQuery { phrases: string[]; words: string[]; exclude: string[]; }
export type Scope = 'all' | 'ot' | 'nt';

/** Supports: word word (all must appear), "exact phrase", -excluded. */
export const parseQuery = (q: string): ParsedQuery => {
  const phrases: string[] = [], words: string[] = [], exclude: string[] = [];
  const rest = q.toLowerCase().replace(/"([^"]+)"/g, (_, p) => { phrases.push(p.trim()); return ' '; });
  for (const t of rest.split(/\s+/).filter(Boolean)) (t.startsWith('-') && t.length > 1 ? exclude : words).push(t.replace(/^-/, ''));
  return { phrases, words, exclude };
};

export const isEmptyQuery = (p: ParsedQuery) => !p.phrases.length && !p.words.length;
export const matchesQuery = (text: string, p: ParsedQuery): boolean => {
  const t = text.toLowerCase();
  return p.phrases.every(x => t.includes(x)) && p.words.every(x => t.includes(x)) && !p.exclude.some(x => t.includes(x));
};
export const inScope = (book: string, scope: Scope): boolean => {
  if (scope === 'all') return true;
  const i = BOOKS.indexOf(book);
  return scope === 'ot' ? i >= 0 && i < 39 : i >= 39;
};
