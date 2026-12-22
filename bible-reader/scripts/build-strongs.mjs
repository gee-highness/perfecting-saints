// Builds the Strong's study data (run once, output is committed):
//   public/bibles/kjvs.json            KJV text (Free Use Bible API "eng_kjv") with Strong's-tagged words
//   public/strongs/kjv/<bookIndex>.json  { "chapter:verse": [[start, end, "G2258"], ...] }   (offsets into kjvs text)
//   public/strongs/lexicon.json        Strong's Greek + Hebrew dictionaries (Open Scriptures, public domain / CC-BY-SA)
// Usage: node scripts/build-strongs.mjs
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';

const API = 'https://bible.helloao.org/api/eng_kjv';
const IDS = ['GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA','1KI','2KI','1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO','ECC','SNG','ISA','JER','LAM','EZK','DAN','HOS','JOL','AMO','OBA','JON','MIC','NAM','HAB','ZEP','HAG','ZEC','MAL','MAT','MRK','LUK','JHN','ACT','ROM','1CO','2CO','GAL','EPH','PHP','COL','1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAS','1PE','2PE','1JN','2JN','3JN','JUD','REV'];
const BOOKS = JSON.parse(readFileSync('public/bibles/kjv.json', 'utf8')); const NAMES = Object.keys(BOOKS);
const COUNTS = NAMES.map(n => Object.keys(BOOKS[n]).length);

const getJson = async (url, tries = 5) => { for (let i = 1; ; i++) { try { const r = await fetch(url); if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`); return await r.json(); } catch (e) { if (i >= tries) throw e; await new Promise(r => setTimeout(r, 1000 * i)); } } };
const pool = async (items, n, fn) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } })); };
const norm = (s) => s.replace(/^([GH])0+(\d)/, '$1$2');

const text = {}, tags = NAMES.map(() => ({}));
const jobs = []; IDS.forEach((id, b) => { for (let c = 1; c <= COUNTS[b]; c++) jobs.push([b, id, c]); });
let done = 0, tagged = 0, suspicious = 0;
await pool(jobs, 8, async ([b, id, c]) => {
  const [ch, words] = await Promise.all([getJson(`${API}/${id}/${c}.json`), getJson(`${API}/${id}/${c}.words.json`)]);
  const bookName = NAMES[b]; (text[bookName] ||= {})[c] = {};
  for (const item of ch.chapter.content) {
    if (item.type !== 'verse') continue;
    const bases = []; let s = '';
    item.content.forEach((part, i) => {
      const t = typeof part === 'string' ? part : (part.text || '');
      if (!t) { bases[i] = s.length; return; }
      if (s && !/\s$/.test(s) && !/^\s/.test(t)) s += ' ';
      bases[i] = s.length; s += t;
    });
    const clean = s.replace(/\s+/g, ' ').trim();
    // offsets must survive whitespace normalisation, so only keep verses whose text needed no change
    const exact = clean === s;
    (text[bookName][c])[item.number] = exact ? s : clean;
    const list = words.verses?.[String(item.number)] || [];
    const out = [];
    for (const w of list) {
      const st = (bases[w.contentIndex] ?? 0) + w.start, en = (bases[w.contentIndex] ?? 0) + w.end;
      const nums = (w.strongs || []).map(norm).filter(Boolean);
      if (!nums.length || en <= st || en > s.length) continue;
      if (!exact && s.slice(st, en).trim().length === 0) continue;
      if (!/[A-Za-z]/.test(s.slice(st, en))) suspicious++;
      out.push([st, en, nums.join(' ')]); tagged++;
    }
    if (out.length) tags[b][`${c}:${item.number}`] = exact ? out : null; // verses we normalised lose tags (rare)
  }
  if (++done % 100 === 0) console.log(`[strongs] ${done}/${jobs.length}`);
});
for (const t of tags) for (const k of Object.keys(t)) if (!t[k]) delete t[k];

mkdirSync('public/strongs/kjv', { recursive: true });
tags.forEach((t, i) => writeFileSync(`public/strongs/kjv/${i}.json`, JSON.stringify(t)));
writeFileSync('public/bibles/kjvs.json', JSON.stringify(text));

// Lexicon
const lex = {};
for (const [prefix, file] of [['G', 'greek'], ['H', 'hebrew']]) {
  const r = await fetch(`https://raw.githubusercontent.com/openscriptures/strongs/master/${file}/strongs-${file}-dictionary.js`);
  const s = await r.text(); const d = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1));
  for (const [k, v] of Object.entries(d)) {
    lex[norm(k)] = { l: v.lemma, t: v.translit || v.xlit, p: v.pron, d: (v.strongs_def || '').trim(), k: (v.kjv_def || '').trim(), e: (v.derivation || '').trim() };
    for (const key of Object.keys(lex[norm(k)])) if (!lex[norm(k)][key]) delete lex[norm(k)][key];
  }
}
writeFileSync('public/strongs/lexicon.json', JSON.stringify(lex));
console.log(`[strongs] ${tagged} tagged words, ${suspicious} odd ranges, ${Object.keys(lex).length} lexicon entries`);
