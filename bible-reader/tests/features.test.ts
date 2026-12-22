import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { BOOKS, CHAPTER_COUNTS } from '../utils/bibleText';
import { PLANS, distribute, formatReading, chapterKey, dayNumber } from '../utils/plans';

describe('canon data', () => {
  it('has 66 books and 1189 chapters', () => {
    expect(BOOKS).toHaveLength(66);
    expect(CHAPTER_COUNTS.reduce((a, b) => a + b, 0)).toBe(1189);
  });
  it('chapter counts match the bundled KJV', () => {
    const kjv = JSON.parse(readFileSync('public/bibles/kjv.json', 'utf8'));
    BOOKS.forEach((b, i) => expect(Object.keys(kjv[b]).length, b).toBe(CHAPTER_COUNTS[i]));
  });
});

describe('reading plans', () => {
  it('distribute keeps order and loses nothing', () => {
    const items = Array.from({ length: 1189 }, (_, i) => i);
    const days = distribute(items, 365);
    expect(days).toHaveLength(365);
    expect(days.flat()).toEqual(items);
  });
  it.each(PLANS.map(p => [p.id, p] as const))('%s has the right number of days and no duplicates', (_id, p) => {
    const days = p.build();
    expect(days).toHaveLength(p.days);
    expect(days.every(d => d.length > 0)).toBe(true);
    const keys = days.flat().map(chapterKey);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it('whole-Bible plans cover all 1189 chapters', () => {
    for (const id of ['year-streams', 'year-straight', 'bible-90']) {
      expect(PLANS.find(p => p.id === id)!.build().flat()).toHaveLength(1189);
    }
  });
  it('formats ranges compactly', () => {
    expect(formatReading([{ book: 'Genesis', chapter: 1 }, { book: 'Genesis', chapter: 2 }, { book: 'Genesis', chapter: 3 }, { book: 'Psalm', chapter: 1 }])).toBe('Genesis 1–3, Psalm 1');
  });
  it('computes the plan day', () => {
    const start = new Date(2026, 0, 1).toISOString();
    expect(dayNumber(start, new Date(2026, 0, 1, 23))).toBe(1);
    expect(dayNumber(start, new Date(2026, 0, 10))).toBe(10);
  });
});

describe('cross-reference shards', () => {
  it('has one shard per book with sane references', () => {
    expect(readdirSync('public/data/xref')).toHaveLength(66);
    const gen = JSON.parse(readFileSync('public/data/xref/0.json', 'utf8'));
    expect(gen['1:1'].length).toBeGreaterThan(3);
    for (const s of gen['1:1']) expect(s).toMatch(/^\d+\.\d+\.\d+(-\d+)?$/);
  });
});

describe('bundled Bible versions', () => {
  const index: { id: string; name: string }[] = JSON.parse(readFileSync('public/bibles/index.json', 'utf8'));
  it.each(index.map(v => [v.id] as const))('%s is complete and matches the canon', (id) => {
    const data = JSON.parse(readFileSync(`public/bibles/${id}.json`, 'utf8'));
    BOOKS.forEach((b, i) => {
      expect(data[b], `${id} ${b}`).toBeDefined();
      expect(Object.keys(data[b]).length, `${id} ${b} chapters`).toBe(CHAPTER_COUNTS[i]);
    });
    expect(data.John['3']['16'].length).toBeGreaterThan(20);
    const verses = Object.values<any>(data).reduce((n, b) => n + Object.values<any>(b).reduce((m, c) => m + Object.keys(c).length, 0), 0);
    expect(verses).toBeGreaterThan(30900);
  });
});

import { parseQuery, matchesQuery, inScope } from '../utils/searchQuery';
import { reviewCard, similarity, dueCards, blankOut } from '../utils/srs';
import { notesToMarkdown } from '../hooks/useStudy';

describe('search query', () => {
  it('requires all words, honours phrases and exclusions', () => {
    const p = parseQuery('"in the beginning" god -darkness');
    expect(matchesQuery('In the beginning God created', p)).toBe(true);
    expect(matchesQuery('In the beginning God and darkness', p)).toBe(false);
    expect(matchesQuery('In the end God', p)).toBe(false);
  });
  it('scopes by testament', () => {
    expect(inScope('Genesis', 'ot')).toBe(true);
    expect(inScope('Matthew', 'ot')).toBe(false);
    expect(inScope('Revelation', 'nt')).toBe(true);
  });
});

describe('memorisation (spaced repetition)', () => {
  const card = { id: '1', book: 'John', chapter: 3, verse: 16, versionId: 'kjv', text: 'For God so loved the world', box: 0, due: 0, streak: 0, createdAt: 0 };
  it('promotes on success and resets on a miss', () => {
    const up = reviewCard(card, true, 1000);
    expect(up.box).toBe(1); expect(up.due).toBeGreaterThan(1000);
    expect(reviewCard({ ...up, box: 4 }, false, 5).box).toBe(0);
  });
  it('lists only due cards, oldest first', () => {
    expect(dueCards([{ ...card, id: 'a', due: 10 }, { ...card, id: 'b', due: 5 }, { ...card, id: 'c', due: 9999999999999 }], 20).map(c => c.id)).toEqual(['b', 'a']);
  });
  it('scores typed recall, ignoring case and punctuation', () => {
    expect(similarity('for god so loved the world!', card.text)).toBe(1);
    expect(similarity('something else entirely', card.text)).toBeLessThan(0.3);
  });
  it('blanks more words at higher levels', () => {
    const t = 'In the beginning God created the heaven and the earth';
    const blanks = (s: string) => (s.match(/_+/g) || []).length;
    expect(blanks(blankOut(t, 5))).toBeGreaterThan(blanks(blankOut(t, 0)));
  });
});

describe('notes export', () => {
  it('writes Markdown with tags', () => {
    const md = notesToMarkdown([{ id: '1', book: 'John', chapter: 3, verse: 16, versionId: 'kjv', verseText: 'For God so loved', note: 'Love!', tags: ['love'], createdAt: 0, updatedAt: 0 }]);
    expect(md).toContain('## John 3:16  #love');
    expect(md).toContain('> For God so loved');
  });
});

import { splitRed } from '../utils/redLetter';
describe('red letter', () => {
  it('splits text around red ranges', () => {
    expect(splitRed('He said hello there', [[8, 13]])).toEqual([['He said ', false], ['hello', true], [' there', false]]);
  });
  it('WEB data points at real text', () => {
    const red = JSON.parse(readFileSync('public/bibles/web-red.json', 'utf8'));
    const web = JSON.parse(readFileSync('public/bibles/web.json', 'utf8'));
    const [a, b] = red.Matthew['5']['3'][0];
    expect(web.Matthew['5']['3'].slice(a, b)).toContain('Blessed are the poor in spirit');
  });
});

import { convertTranslation, isOpenlyLicensed, licenseLabel, speechLang } from '../utils/library';
describe('Bible library (Free Use Bible API)', () => {
  const sample = { books: [
    { id: 'JHN', chapters: [{ chapter: { number: 3, content: [
      { type: 'heading', text: 'Jesus and Nicodemus' }, { type: 'line_break' },
      { type: 'verse', number: 16, text: 'For God so   loved the world', footnotes: [] },
      { type: 'verse', number: 17, text: 'For God did not send his Son', footnotes: [] },
      { type: 'verse', number: 18, text: '   ' },
    ] } }] },
    { id: 'TOB', chapters: [{ chapter: { number: 1, content: [{ type: 'verse', number: 1, text: 'Deuterocanon is skipped' }] } }] },
  ] };
  it('converts to canonical books and cleans text', () => {
    const books = convertTranslation(sample);
    expect(books).toHaveLength(1);
    expect(books[0].name).toBe('John');
    expect(books[0].chapters[0].verses).toEqual([{ verse: 16, text: 'For God so loved the world' }, { verse: 17, text: 'For God did not send his Son' }]);
  });
  it('only treats openly licensed texts as safe by default', () => {
    const base = { id: 'x', name: 'X', englishName: 'X', language: 'eng', textDirection: 'ltr', numberOfBooks: 66, totalNumberOfVerses: 1, simpleCompleteTranslationApiLink: '' } as const;
    expect(isOpenlyLicensed({ ...base, license: { commercialUse: 'allowed', derivatives: 'allowed' } } as any)).toBe(true);
    expect(isOpenlyLicensed({ ...base, license: { commercialUse: 'not-allowed', derivatives: 'not-allowed' } } as any)).toBe(false);
    expect(isOpenlyLicensed(base as any)).toBe(false);
    expect(licenseLabel({ ...base, license: { publicDomain: true } } as any)).toBe('Public domain');
    expect(licenseLabel({ ...base, license: { commercialUse: 'allowed' }, licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' } as any)).toBe('CC BY-SA 4.0');
  });
  it('maps language codes for speech', () => { expect(speechLang('spa')).toBe('es'); expect(speechLang('xyz')).toBeUndefined(); });
});

import { splitTagged } from '../utils/strongs';
import { COMMENTARIES, getCommentary } from '../utils/commentary';
describe("Strong's numbers", () => {
  const kjvs = JSON.parse(readFileSync('public/bibles/kjvs.json', 'utf8'));
  const lex = JSON.parse(readFileSync('public/strongs/lexicon.json', 'utf8'));
  const shard = (i: number) => JSON.parse(readFileSync(`public/strongs/kjv/${i}.json`, 'utf8'));
  it('KJV+ is a complete Bible', () => {
    BOOKS.forEach((b, i) => expect(Object.keys(kjvs[b]).length, b).toBe(CHAPTER_COUNTS[i]));
  });
  it('tags line up with words (Genesis 1:1, John 3:16)', () => {
    const g = splitTagged(kjvs.Genesis['1']['1'], shard(0)['1:1']).filter(p => p.nums).map(p => `${p.text}=${p.nums!.join('+')}`);
    expect(g).toContain('created=H1254'); expect(g).toContain('God=H430'); expect(g).toContain('earth=H776');
    const j = splitTagged(kjvs.John['3']['16'], shard(42)['3:16']).filter(p => p.nums).map(p => `${p.text}=${p.nums!.join('+')}`);
    expect(j).toContain('loved=G25'); expect(j).toContain('believeth=G4100');
  });
  it('every tag number has a dictionary entry (almost always)', () => {
    let total = 0, missing = 0;
    for (const i of [0, 18, 42, 44]) for (const tags of Object.values<any[]>(shard(i))) for (const t of tags) for (const n of t[2].split(' ')) { total++; if (!lex[n]) missing++; }
    expect(missing / total).toBeLessThan(0.01);
  });
  it('lexicon entries carry lemma, transliteration and definition', () => {
    expect(lex.H1254.l.normalize('NFC')).toContain('ר'); expect(lex.G25.t).toBe('agapáō'); expect(lex.G25.d).toMatch(/love/i);
    expect(Object.keys(lex).length).toBeGreaterThan(14000);
  });
  it('splitTagged keeps untagged text between words', () => {
    expect(splitTagged('a b c', [[2, 3, 'G1']]).map(p => p.text).join('')).toBe('a b c');
  });
});

describe('commentary', () => {
  it('lists seven commentaries with licences, one bundled', () => {
    expect(COMMENTARIES).toHaveLength(7); expect(COMMENTARIES.filter(c => c.bundled)).toHaveLength(1);
    COMMENTARIES.forEach(c => expect(c.license).toBeTruthy());
  });
  it('bundled Matthew Henry data covers the Bible', () => {
    const gen = JSON.parse(readFileSync('public/commentary/matthew-henry/0.json', 'utf8'));
    expect(Object.keys(gen.chapters).length).toBeGreaterThan(45);
    expect(Object.values<any>(gen.chapters)[0].v['1'].length).toBeGreaterThan(50);
    const john = JSON.parse(readFileSync('public/commentary/matthew-henry/42.json', 'utf8'));
    expect(Object.keys(john.chapters['3'].v).length).toBeGreaterThanOrEqual(2); expect(Object.values<string>(john.chapters['3'].v).join(' ')).toMatch(/Nicodemus/);
  });
  it('reads bundled commentary through the loader', async () => {
    const orig = globalThis.fetch;
    globalThis.fetch = (async (u: string) => ({ ok: true, json: async () => JSON.parse(readFileSync(`public${u.replace(/^\/bible(?=\/)/, '')}`, 'utf8')) })) as any;
    try { const r = await getCommentary(COMMENTARIES[0], 'John', 3); expect(Object.keys(r.chapter?.v || {}).length).toBeGreaterThanOrEqual(2); } finally { globalThis.fetch = orig; }
  });
});

import { PIPER_VOICES } from '../utils/piperEngine';
describe('natural voices', () => {
  it('ships every voice compressed with its config', () => {
    expect(PIPER_VOICES).toHaveLength(2);
    for (const v of PIPER_VOICES) {
      expect(v.hosted, v.key).toBe(true);
      const model = readFileSync(`public/voices/${v.key}.int8w.onnx`);
      expect(model.length / 1e6, v.key).toBeLessThan(20);
      const cfg = JSON.parse(readFileSync(`public/voices/${v.key}.onnx.json`, 'utf8'));
      expect(cfg.audio.sample_rate).toBeGreaterThan(8000); expect(cfg.espeak.voice).toMatch(/^en/);
    }
  });
});
