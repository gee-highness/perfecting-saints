import { Book } from '../types';
import { BOOKS } from './bibleText';

// Free Use Bible API (AO Lab) — https://bible.helloao.org — open, key-less JSON API with 1,500+ translations.
// Texts keep their own licences, so each one is shown to the user and risky ones are hidden by default.
export const API_BASE = 'https://bible.helloao.org';

export interface CatalogEntry {
  id: string; name: string; englishName: string; shortName?: string;
  language: string; languageName?: string; languageEnglishName?: string;
  textDirection: 'ltr' | 'rtl';
  licenseUrl?: string;
  license?: { attribution?: string; commercialUse?: string; derivatives?: string; publicDomain?: boolean; copyleft?: boolean };
  numberOfBooks: number; totalNumberOfVerses: number;
  simpleCompleteTranslationApiLink: string;
}

const CATALOG_CACHE = 'library-catalog-v1';
const CATALOG_URL = `${API_BASE}/api/available_translations.json`;

/** Fetches the translation catalogue, falling back to the last copy when offline. */
export const fetchCatalog = async (): Promise<CatalogEntry[]> => {
  const cache = await caches.open(CATALOG_CACHE);
  try {
    const res = await fetch(CATALOG_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await cache.put(CATALOG_URL, res.clone());
    return (await res.json()).translations;
  } catch (e) {
    const hit = await cache.match(CATALOG_URL);
    if (hit) return (await hit.json()).translations;
    throw e;
  }
};

/** True when the licence allows free redistribution and adaptation, including commercial apps. */
export const isOpenlyLicensed = (t: CatalogEntry) => t.license?.commercialUse === 'allowed' && t.license?.derivatives === 'allowed';

export const licenseLabel = (t: CatalogEntry): string => {
  const l = t.license;
  if (!l) return 'Licence unknown';
  if (l.publicDomain) return 'Public domain';
  const m = t.licenseUrl?.match(/licenses\/([a-z-]+)\/(\d\.\d)/i);
  if (m) return `CC ${m[1].toUpperCase()} ${m[2]}`;
  return `${l.commercialUse === 'allowed' ? 'Open' : 'Non-commercial'} licence`;
};

const USFX = ['GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA','1KI','2KI','1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO','ECC','SNG','ISA','JER','LAM','EZK','DAN','HOS','JOL','AMO','OBA','JON','MIC','NAM','HAB','ZEP','HAG','ZEC','MAL','MAT','MRK','LUK','JHN','ACT','ROM','1CO','2CO','GAL','EPH','PHP','COL','1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAS','1PE','2PE','1JN','2JN','3JN','JUD','REV'];

/** Converts a `complete.simple.json` payload into the app's Book format (canonical English book keys). */
export const convertTranslation = (data: any): Book[] => {
  const out: Book[] = [];
  for (const b of data.books || []) {
    const idx = USFX.indexOf(String(b.id).toUpperCase());
    if (idx < 0) continue; // skips deuterocanon / extras
    const chapters = (b.chapters || []).map((c: any) => {
      const ch = c.chapter || c;
      const byNum = new Map<number, string>();
      for (const item of ch.content || []) {
        if (item.type !== 'verse') continue;
        const text = (typeof item.text === 'string' ? item.text : Array.isArray(item.content) ? item.content.filter((x: any) => typeof x === 'string').join(' ') : '').replace(/\s+/g, ' ').trim();
        if (text) byNum.set(item.number, ((byNum.get(item.number) || '') + ' ' + text).trim());
      }
      return { chapter: ch.number, verses: [...byNum.entries()].sort((a, z) => a[0] - z[0]).map(([verse, text]) => ({ verse, text })) };
    }).filter((c: any) => c.verses.length);
    if (chapters.length) out.push({ name: BOOKS[idx], chapters });
  }
  return out.sort((a, z) => BOOKS.indexOf(a.name) - BOOKS.indexOf(z.name));
};

export const downloadTranslation = async (t: CatalogEntry, onProgress: (p: number, msg: string) => void): Promise<Book[]> => {
  onProgress(0.05, 'Downloading…');
  const res = await fetch(`${API_BASE}${t.simpleCompleteTranslationApiLink}`);
  if (!res.ok) throw new Error(`Download failed (HTTP ${res.status})`);
  const total = Number(res.headers.get('Content-Length')) || 0;
  let data: any;
  if (res.body && total) {
    const reader = res.body.getReader(); const chunks: Uint8Array[] = []; let got = 0;
    for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); got += value.length; onProgress(0.05 + 0.7 * (got / total), 'Downloading…'); }
    data = JSON.parse(await new Blob(chunks).text());
  } else data = await res.json();
  onProgress(0.8, 'Preparing…');
  const books = convertTranslation(data);
  if (!books.length) throw new Error('This translation has no readable books');
  return books;
};

const LANG2: Record<string, string> = { eng: 'en', spa: 'es', deu: 'de', fra: 'fr', por: 'pt', ita: 'it', rus: 'ru', cmn: 'zh', zho: 'zh', ind: 'id', ron: 'ro', nld: 'nl', pol: 'pl', ukr: 'uk', tur: 'tr', arb: 'ar', ara: 'ar', heb: 'he', hin: 'hi', jpn: 'ja', kor: 'ko', swh: 'sw', swa: 'sw', vie: 'vi', tha: 'th', ell: 'el', grc: 'el', fin: 'fi', swe: 'sv', nor: 'no', dan: 'da', ces: 'cs', hun: 'hu', tgl: 'fil', fas: 'fa', pes: 'fa', ben: 'bn', tam: 'ta', urd: 'ur', amh: 'am' };
/** Maps an ISO 639-3 code to a BCP-47 tag for speech synthesis (undefined when unknown). */
export const speechLang = (iso3?: string): string | undefined => (iso3 ? LANG2[iso3] : undefined);
