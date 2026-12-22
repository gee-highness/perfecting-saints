// Builds an offline commentary pack from the Free Use Bible API: node scripts/build-commentary.mjs matthew-henry
// Output: public/commentary/<id>/<bookIndex>.json = { intro?, chapters: { "<n>": { intro?, v: { "<verse>": "text" } } } }
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';

const id = process.argv[2] || 'matthew-henry';
const API = `https://bible.helloao.org/api/c/${id}`;
const IDS = ['GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA','1KI','2KI','1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO','ECC','SNG','ISA','JER','LAM','EZK','DAN','HOS','JOL','AMO','OBA','JON','MIC','NAM','HAB','ZEP','HAG','ZEC','MAL','MAT','MRK','LUK','JHN','ACT','ROM','1CO','2CO','GAL','EPH','PHP','COL','1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAS','1PE','2PE','1JN','2JN','3JN','JUD','REV'];
const kjv = JSON.parse(readFileSync('public/bibles/kjv.json', 'utf8')); const NAMES = Object.keys(kjv);
const getJson = async (url, tries = 5) => { for (let i = 1; ; i++) { try { const r = await fetch(url); if (r.status === 404) return null; if (!r.ok) throw new Error(`HTTP ${r.status}`); return await r.json(); } catch (e) { if (i >= tries) throw e; await new Promise(r => setTimeout(r, 1000 * i)); } } };
const pool = async (items, n, fn) => { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) await fn(items[i++]); })); };

const books = (await getJson(`${API}/books.json`)).books;
const out = NAMES.map(() => ({ chapters: {} }));
const jobs = [];
for (const b of books) {
  const bi = IDS.indexOf(b.id); if (bi < 0) continue;
  if (b.introduction) out[bi].intro = b.introduction.trim();
  for (let c = 1; c <= Object.keys(kjv[NAMES[bi]]).length; c++) jobs.push([bi, b.id, c]);
}
let n = 0;
await pool(jobs, 8, async ([bi, bid, c]) => {
  const d = await getJson(`${API}/${bid}/${c}.json`); if (!d) return;
  const ch = { v: {} }; if (d.chapter.introduction) ch.intro = d.chapter.introduction.trim();
  for (const it of d.chapter.content || []) {
    if (it.type !== 'verse') continue;
    const txt = (it.content || []).map(x => (typeof x === 'string' ? x : x.text || '')).join(' ').trim();
    if (txt) ch.v[it.number] = ((ch.v[it.number] || '') + '\n' + txt).trim();
  }
  if (Object.keys(ch.v).length || ch.intro) out[bi].chapters[c] = ch;
  if (++n % 200 === 0) console.log(`[commentary] ${n}/${jobs.length}`);
});
mkdirSync(`public/commentary/${id}`, { recursive: true });
out.forEach((o, i) => writeFileSync(`public/commentary/${id}/${i}.json`, JSON.stringify(o)));
console.log(`[commentary] ${id}: ${n} chapters`);
