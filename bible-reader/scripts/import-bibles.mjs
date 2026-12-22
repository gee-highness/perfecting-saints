// Imports public-domain / CC0 Bible translations into public/bibles in the app's compact format
// { "Genesis": { "1": { "1": "text" } } }. Usage: node scripts/import-bibles.mjs <download-dir>
//   <dir>/{ASV,BBE,Darby,Webster,Geneva1599,Rotherham}.json  (scrollmapper/bible_databases)
//   <dir>/web/engwebp_usfx.xml                                      (ebible.org, World English Bible)
import { readFileSync, writeFileSync } from 'node:fs';

const BOOKS = ['Genesis','Exodus','Leviticus','Numbers','Deuteronomy','Joshua','Judges','Ruth','1 Samuel','2 Samuel','1 Kings','2 Kings','1 Chronicles','2 Chronicles','Ezra','Nehemiah','Esther','Job','Psalm','Proverbs','Ecclesiastes','Song Of Solomon','Isaiah','Jeremiah','Lamentations','Ezekiel','Daniel','Hosea','Joel','Amos','Obadiah','Jonah','Micah','Nahum','Habakkuk','Zephaniah','Haggai','Zechariah','Malachi','Matthew','Mark','Luke','John','Acts','Romans','1 Corinthians','2 Corinthians','Galatians','Ephesians','Philippians','Colossians','1 Thessalonians','2 Thessalonians','1 Timothy','2 Timothy','Titus','Philemon','Hebrews','James','1 Peter','2 Peter','1 John','2 John','3 John','Jude','Revelation'];
const USFX = ['GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA','1KI','2KI','1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO','ECC','SNG','ISA','JER','LAM','EZK','DAN','HOS','JOL','AMO','OBA','JON','MIC','NAM','HAB','ZEP','HAG','ZEC','MAL','MAT','MRK','LUK','JHN','ACT','ROM','1CO','2CO','GAL','EPH','PHP','COL','1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAS','1PE','2PE','1JN','2JN','3JN','JUD','REV'];

const canon = (n) => {
  const s = n.toLowerCase().replace(/^iii /, '3 ').replace(/^ii /, '2 ').replace(/^i /, '1 ').replace(/ of john$/, '').replace(/^psalms$/, 'psalm').replace(/^song of (solomon|songs)$/, 'song of solomon');
  return BOOKS.find(b => b.toLowerCase() === s);
};
const clean = (t) => t.replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();

const fromScrollmapper = (file) => {
  const d = JSON.parse(readFileSync(file, 'utf8')); const out = {};
  for (const b of d.books) {
    const name = canon(b.name); if (!name) continue;
    out[name] = {};
    for (const c of b.chapters) { out[name][c.chapter] = {}; for (const v of c.verses) { const t = clean(v.text); if (t) out[name][c.chapter][v.verse] = t; } }
  }
  return out;
};

const red = {}; // words of Jesus (WEB): { Book: { ch: { v: [[start,end],...] } } }
const fromUsfx = (file) => {
  const xml = readFileSync(file, 'utf8'); const out = {};
  for (const m of xml.matchAll(/<book id="([A-Z0-9]{3})"[^>]*>([\s\S]*?)<\/book>/g)) {
    const i = USFX.indexOf(m[1]); if (i < 0) continue;
    const body = m[2].replace(/<f[ >][\s\S]*?<\/f>/g, '').replace(/<x[ >][\s\S]*?<\/x>/g, '').replace(/<fig[ >][\s\S]*?<\/fig>/g, '');
    const book = (out[BOOKS[i]] = {}); let ch = 0, v = 0, inV = false, inRed = false;
    const raw = {}; const marks = {}; // raw text per verse and raw offsets of red spans
    for (const t of body.matchAll(/<c id="(\d+)"\s*\/>|<v id="(\d+)"[^>]*\/>|<ve\s*\/>|<[^>]+>|[^<]+/g)) {
      if (t[1]) { ch = +t[1]; book[ch] ||= {}; inV = false; }
      else if (t[2]) { v = +t[2]; inV = true; book[ch][v] = ''; }
      else if (t[0] === '<wj>') inRed = true;
      else if (t[0] === '</wj>') inRed = false;
      else if (t[0] === '<ve/>' || /^<ve\s*\/>$/.test(t[0])) inV = false;
      else if (inV && !t[0].startsWith('<')) {
        if (inRed) (marks[`${ch}:${v}`] ||= []).push([book[ch][v].length, book[ch][v].length + t[0].length]);
        book[ch][v] += t[0];
      }
    }
    for (const [k, spans] of Object.entries(marks)) {
      const [c, vv] = k.split(':'); const rawText = book[c][vv]; const cleaned = clean(rawText);
      const map = (idx) => Math.min(cleaned.length, clean(rawText.slice(0, idx)).length + (/\s$/.test(rawText.slice(0, idx)) && idx > 0 ? 1 : 0));
      const merged = [];
      for (const [a, b] of spans) { let x = map(a), y = map(b); while (cleaned[x] === ' ') x++; while (y > x && cleaned[y - 1] === ' ') y--; while (/[”’]/.test(cleaned[y] || '')) y++; if (y > x) { const l = merged[merged.length - 1]; if (l && x - l[1] <= 1) l[1] = y; else merged.push([x, y]); } }
      if (merged.length) ((red[BOOKS[i]] ||= {})[c] ||= {})[vv] = merged;
    }
    for (const c of Object.values(book)) for (const k of Object.keys(c)) { c[k] = clean(c[k]); if (!c[k]) delete c[k]; }
  }
  return out;
};

const dir = process.argv[2];
const jobs = [
  ['web', 'WEB - World English Bible', () => fromUsfx(`${dir}/web/engwebp_usfx.xml`)],
  ['asv', 'ASV - American Standard Version (1901)', () => fromScrollmapper(`${dir}/ASV.json`)],
  ['bbe', 'BBE - Bible in Basic English', () => fromScrollmapper(`${dir}/BBE.json`)],
  ['darby', 'DBY - Darby Bible (1889)', () => fromScrollmapper(`${dir}/Darby.json`)],
  ['webster', 'WBT - Webster Bible (1833)', () => fromScrollmapper(`${dir}/Webster.json`)],
  ['rotherham', 'ROTH - Rotherham Emphasized Bible', () => fromScrollmapper(`${dir}/Rotherham.json`)],
  ['geneva', 'GNV - Geneva Bible (1599)', () => fromScrollmapper(`${dir}/Geneva1599.json`)],
];
const index = JSON.parse(readFileSync('public/bibles/index.json', 'utf8')).filter(v => !jobs.some(j => j[0] === v.id));
for (const [id, name, run] of jobs) {
  const data = run();
  const missing = BOOKS.filter(b => !data[b]);
  if (missing.length) throw new Error(`${id}: missing books ${missing.join(', ')}`);
  writeFileSync(`public/bibles/${id}.json`, JSON.stringify(data));
  index.push({ id, name, precache: false });
  console.log(id, Object.values(data).reduce((n, b) => n + Object.values(b).reduce((m, c) => m + Object.keys(c).length, 0), 0), 'verses');
}
writeFileSync('public/bibles/web-red.json', JSON.stringify(red));
writeFileSync('public/bibles/index.json', JSON.stringify(index, null, 4) + '\n');
