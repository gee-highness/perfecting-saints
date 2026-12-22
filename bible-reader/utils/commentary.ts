import { asset } from './base';
import { BOOKS } from './bibleText';

export interface CommentaryInfo { id: string; name: string; short: string; license: string; bundled?: boolean; approxMB: number; }

// Matthew Henry ships with the app (built by scripts/build-commentary.mjs). The others are fetched on demand from the
// Free Use Bible API (https://bible.helloao.org), cached on the device, and can be downloaded in full for offline use.
export const COMMENTARIES: CommentaryInfo[] = [
  { id: 'matthew-henry', name: 'Matthew Henry Bible Commentary', short: 'Matthew Henry', license: 'Public domain', bundled: true, approxMB: 32 },
  { id: 'john-gill', name: 'John Gill Bible Commentary', short: 'John Gill', license: 'Public domain', approxMB: 40 },
  { id: 'jamieson-fausset-brown', name: 'Jamieson-Fausset-Brown Commentary', short: 'JFB', license: 'Public domain', approxMB: 8 },
  { id: 'adam-clarke', name: 'Adam Clarke Bible Commentary', short: 'Adam Clarke', license: 'Public domain', approxMB: 25 },
  { id: 'john-calvin', name: "John Calvin's Commentaries", short: 'Calvin', license: 'Public domain', approxMB: 15 },
  { id: 'keil-delitzsch', name: 'Keil & Delitzsch Old Testament Commentary', short: 'Keil-Delitzsch', license: 'Public domain', approxMB: 15 },
  { id: 'tyndale', name: 'Tyndale Open Study Notes', short: 'Tyndale', license: 'CC BY-SA 4.0 (Tyndale House)', approxMB: 4 },
];

const IDS = ['GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA','1KI','2KI','1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO','ECC','SNG','ISA','JER','LAM','EZK','DAN','HOS','JOL','AMO','OBA','JON','MIC','NAM','HAB','ZEP','HAG','ZEC','MAL','MAT','MRK','LUK','JHN','ACT','ROM','1CO','2CO','GAL','EPH','PHP','COL','1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAS','1PE','2PE','1JN','2JN','3JN','JUD','REV'];
export interface CommentaryChapter { intro?: string; v: Record<string, string>; }
export interface CommentaryResult { bookIntro?: string; chapter?: CommentaryChapter; }

const API = 'https://bible.helloao.org/api/c';
const CACHE = 'commentary-v1';

const norm = (d: any): CommentaryChapter => {
  const ch: CommentaryChapter = { v: {} };
  if (d.chapter?.introduction) ch.intro = String(d.chapter.introduction).trim();
  for (const it of d.chapter?.content || []) {
    if (it.type !== 'verse') continue;
    const txt = (it.content || []).map((x: any) => (typeof x === 'string' ? x : x.text || '')).join(' ').trim();
    if (txt) ch.v[it.number] = ((ch.v[it.number] || '') + '\n' + txt).trim();
  }
  return ch;
};

const bundledBooks = new Map<string, Promise<any>>();
const bundled = (id: string, bi: number) => {
  const k = `${id}/${bi}`;
  if (!bundledBooks.has(k)) bundledBooks.set(k, fetch(asset(`commentary/${id}/${bi}.json`)).then(r => { if (!r.ok) throw new Error('Commentary unavailable'); return r.json(); }).catch(e => { bundledBooks.delete(k); throw e; }));
  return bundledBooks.get(k)!;
};

export const getCommentary = async (info: CommentaryInfo, book: string, chapter: number): Promise<CommentaryResult> => {
  const bi = BOOKS.indexOf(book); if (bi < 0) return {};
  if (info.bundled) { const b = await bundled(info.id, bi); return { bookIntro: b.intro, chapter: b.chapters?.[chapter] }; }
  const url = `${API}/${info.id}/${IDS[bi]}/${chapter}.json`;
  const cache = await caches.open(CACHE);
  let res = await cache.match(url);
  if (!res) {
    const net = await fetch(url);
    if (net.status === 404) return {};
    if (!net.ok) throw new Error(`HTTP ${net.status}`);
    await cache.put(url, net.clone()); res = net;
  }
  return { chapter: norm(await res.json()) };
};

const FLAG = 'bible-reader-offline-resources';
const flags = (): Record<string, boolean> => { try { return JSON.parse(localStorage.getItem(FLAG) || '{}'); } catch { return {}; } };
export const isOfflineReady = (key: string) => !!flags()[key];
const setReady = (key: string) => { try { localStorage.setItem(FLAG, JSON.stringify({ ...flags(), [key]: true })); } catch { /* ignore */ } };

const pool = async <T,>(items: T[], n: number, fn: (x: T) => Promise<void>) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await fn(items[i++]); })); };

/** Downloads a whole commentary so it works without a connection. */
export const downloadCommentary = async (info: CommentaryInfo, onProgress: (p: number) => void): Promise<void> => {
  if (info.bundled) {
    let n = 0; await pool(BOOKS.map((_, i) => i), 6, async (i) => { await bundled(info.id, i); onProgress(++n / BOOKS.length); });
  } else {
    const jobs: [number, number][] = []; const counts = (await import('./bibleText')).CHAPTER_COUNTS;
    counts.forEach((c, bi) => { for (let ch = 1; ch <= c; ch++) jobs.push([bi, ch]); });
    let n = 0; await pool(jobs, 6, async ([bi, ch]) => { await getCommentary(info, BOOKS[bi], ch); onProgress(++n / jobs.length); });
  }
  setReady(`commentary:${info.id}`);
};

/** Downloads Strong's numbers (tagged KJV text, per-book tags and the lexicon) for offline use. */
export const downloadStrongsPack = async (onProgress: (p: number) => void): Promise<void> => {
  const urls = ['/strongs/lexicon.json', '/bibles/kjvs.json', ...BOOKS.map((_, i) => `/strongs/kjv/${i}.json`)];
  let n = 0; await pool(urls, 4, async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`Could not download ${u}`); await r.arrayBuffer(); onProgress(++n / urls.length); });
  setReady('strongs');
};
