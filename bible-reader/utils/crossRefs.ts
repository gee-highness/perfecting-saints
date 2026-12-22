import { BOOKS } from './bibleText';
import { asset } from './base';

export interface CrossRef { book: string; chapter: number; verse: number; endVerse?: number; }

const shards = new Map<number, Promise<Record<string, string[]>>>();
const loadShard = (i: number) => {
  if (!shards.has(i)) shards.set(i, fetch(asset(`data/xref/${i}.json`)).then(r => r.json()).catch(() => { shards.delete(i); return {}; }));
  return shards.get(i)!;
};

/** Top cross-references for a verse (OpenBible.info dataset, CC-BY), most-voted first. Works offline. */
export const getCrossRefs = async (book: string, chapter: number, verse: number): Promise<CrossRef[]> => {
  const bi = BOOKS.indexOf(book);
  if (bi < 0) return [];
  const shard = await loadShard(bi);
  return (shard[`${chapter}:${verse}`] || []).map(s => {
    const [b, c, rest] = s.split('.');
    const [v, end] = rest.split('-').map(Number);
    return { book: BOOKS[+b], chapter: +c, verse: v, endVerse: end };
  });
};

export const refLabel = (r: CrossRef) => `${r.book} ${r.chapter}:${r.verse}${r.endVerse ? `–${r.endVerse}` : ''}`;
