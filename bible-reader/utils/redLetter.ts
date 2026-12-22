// Words of Jesus (World English Bible only), as character ranges per verse.
import { asset } from './base';
type Ranges = [number, number][];
let cache: Promise<Record<string, Record<string, Record<string, Ranges>>>> | null = null;

export const loadRedLetter = () => (cache ||= fetch(asset('bibles/web-red.json')).then(r => (r.ok ? r.json() : {})).catch(() => { cache = null; return {}; }));

export const redRanges = (data: Awaited<ReturnType<typeof loadRedLetter>>, book: string, chapter: number, verse: number): Ranges =>
  data[book]?.[chapter]?.[verse] || [];

/** Splits verse text into [text, isRed] pieces. */
export const splitRed = (text: string, ranges: Ranges): [string, boolean][] => {
  if (!ranges.length) return [[text, false]];
  const out: [string, boolean][] = []; let pos = 0;
  for (const [a, b] of ranges) { if (a > pos) out.push([text.slice(pos, a), false]); out.push([text.slice(a, b), true]); pos = b; }
  if (pos < text.length) out.push([text.slice(pos), false]);
  return out;
};
