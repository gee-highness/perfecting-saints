import { BOOKS, getVerseRange } from './bibleText';
import { asset } from './base';

export interface LexEntry { l?: string; t?: string; p?: string; d?: string; k?: string; e?: string; }
export type VerseTag = [number, number, string]; // [start, end, "G3056 G1234"] offsets into the KJV+ text

let lexPromise: Promise<Record<string, LexEntry>> | null = null;
export const loadLexicon = () => (lexPromise ||= fetch(asset('strongs/lexicon.json')).then(r => { if (!r.ok) throw new Error('Lexicon unavailable'); return r.json(); }).catch(e => { lexPromise = null; throw e; }));

const shards = new Map<number, Promise<Record<string, VerseTag[]>>>();
export const loadShard = (bookIndex: number) => {
  if (!shards.has(bookIndex)) shards.set(bookIndex, fetch(asset(`strongs/kjv/${bookIndex}.json`)).then(r => { if (!r.ok) throw new Error('Strong\'s data unavailable'); return r.json(); }).catch(e => { shards.delete(bookIndex); throw e; }));
  return shards.get(bookIndex)!;
};

export const getVerseTags = async (book: string, chapter: number, verse: number): Promise<VerseTag[]> => {
  const bi = BOOKS.indexOf(book); if (bi < 0) return [];
  return (await loadShard(bi))[`${chapter}:${verse}`] || [];
};

export interface TaggedWord { text: string; nums: string[]; }
/** Splits a KJV+ verse into plain / Strong's-tagged pieces. */
export const splitTagged = (text: string, tags: VerseTag[]): { text: string; nums?: string[] }[] => {
  const out: { text: string; nums?: string[] }[] = []; let pos = 0;
  for (const [s, e, n] of [...tags].sort((a, b) => a[0] - b[0])) {
    if (s < pos) continue;
    if (s > pos) out.push({ text: text.slice(pos, s) });
    out.push({ text: text.slice(s, e), nums: n.split(' ') }); pos = e;
  }
  if (pos < text.length) out.push({ text: text.slice(pos) });
  return out;
};

export const isHebrew = (num: string) => num.startsWith('H');
export const testamentLabel = (num: string) => (isHebrew(num) ? 'Hebrew' : 'Greek');

/** The KJV+ text and tags for a verse (used by Word study, whichever translation you are reading). */
export const getKjvsVerse = async (book: string, chapter: number, verse: number) => ({
  text: await getVerseRange('kjvs', book, chapter, verse), tags: await getVerseTags(book, chapter, verse),
});

export interface Occurrence { book: string; chapter: number; verse: number; }
const occCache = new Map<string, Promise<Occurrence[]>>();
/** Every verse where a Strong's number is used (scans the tagged text once; cached). */
export const findOccurrences = (num: string): Promise<Occurrence[]> => {
  if (!occCache.has(num)) {
    const startBooks = isHebrew(num) ? [0, 39] : [39, 66];
    occCache.set(num, (async () => {
      const found: Occurrence[] = [];
      for (let bi = startBooks[0]; bi < startBooks[1]; bi++) {
        const shard = await loadShard(bi);
        for (const [key, tags] of Object.entries(shard)) {
          if (tags.some(t => t[2].split(' ').includes(num))) { const [c, v] = key.split(':').map(Number); found.push({ book: BOOKS[bi], chapter: c, verse: v }); }
        }
      }
      return found;
    })());
  }
  return occCache.get(num)!;
};
