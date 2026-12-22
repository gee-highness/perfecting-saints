import { BOOKS, CHAPTER_COUNTS } from './bibleText';

export interface PlanChapter { book: string; chapter: number; }
export interface PlanDef { id: string; name: string; description: string; days: number; build: () => PlanChapter[][]; }

const all: PlanChapter[] = BOOKS.flatMap((book, i) => Array.from({ length: CHAPTER_COUNTS[i] }, (_, c) => ({ book, chapter: c + 1 })));
const range = (from: string, to: string) => all.slice(all.findIndex(x => x.book === from), all.length - [...all].reverse().findIndex(x => x.book === to));
const PSALMS = all.filter(c => c.book === 'Psalm');
const NT = range('Matthew', 'Revelation');
const OT_NO_PSALMS = range('Genesis', 'Malachi').filter(c => c.book !== 'Psalm');

/** Splits a list into `days` nearly-equal, in-order groups. */
export const distribute = <T,>(items: T[], days: number): T[][] => {
  const out: T[][] = [];
  for (let d = 0; d < days; d++) out.push(items.slice(Math.floor((d * items.length) / days), Math.floor(((d + 1) * items.length) / days)));
  return out;
};

const merge = (...streams: PlanChapter[][][]) => streams[0].map((_, d) => streams.flatMap(s => s[d] || []));

export const PLANS: PlanDef[] = [
  { id: 'year-streams', name: 'Bible in a Year — Three Streams', description: 'Each day: Old Testament, a Psalm and the New Testament.', days: 365, build: () => merge(distribute(OT_NO_PSALMS, 365), distribute(PSALMS, 365), distribute(NT, 365)) },
  { id: 'year-straight', name: 'Bible in a Year — Cover to Cover', description: 'Genesis to Revelation in order, about 3 chapters a day.', days: 365, build: () => distribute(all, 365) },
  { id: 'bible-90', name: 'Bible in 90 Days', description: 'An intensive read-through, about 13 chapters a day.', days: 90, build: () => distribute(all, 90) },
  { id: 'nt-90', name: 'New Testament in 90 Days', description: 'About 3 chapters a day.', days: 90, build: () => distribute(NT, 90) },
  { id: 'nt-30', name: 'New Testament in 30 Days', description: 'About 9 chapters a day.', days: 30, build: () => distribute(NT, 30) },
  { id: 'gospels-30', name: 'The Four Gospels in 30 Days', description: 'Matthew, Mark, Luke and John.', days: 30, build: () => distribute(range('Matthew', 'John'), 30) },
  { id: 'psalms-30', name: 'Psalms in 30 Days', description: 'Five psalms a day.', days: 30, build: () => distribute(PSALMS, 30) },
  { id: 'proverbs-31', name: 'Proverbs in a Month', description: 'One chapter of wisdom a day.', days: 31, build: () => distribute(all.filter(c => c.book === 'Proverbs'), 31) },
];

export const chapterKey = (c: PlanChapter) => `${c.book}|${c.chapter}`;

export const formatReading = (chapters: PlanChapter[]): string => {
  const parts: { book: string; start: number; end: number }[] = [];
  for (const c of chapters) {
    const last = parts[parts.length - 1];
    if (last && last.book === c.book && last.end === c.chapter - 1) last.end = c.chapter;
    else parts.push({ book: c.book, start: c.chapter, end: c.chapter });
  }
  return parts.map(p => `${p.book} ${p.start}${p.end > p.start ? `–${p.end}` : ''}`).join(', ');
};

export const dayNumber = (startISO: string, now = new Date()): number => {
  const s = new Date(startISO); s.setHours(0, 0, 0, 0);
  const n = new Date(now); n.setHours(0, 0, 0, 0);
  return Math.round((n.getTime() - s.getTime()) / 86400000) + 1;
};
