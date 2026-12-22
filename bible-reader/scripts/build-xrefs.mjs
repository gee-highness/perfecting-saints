// Builds compact, per-book cross-reference shards from the OpenBible.info dataset (CC-BY).
// Usage: node scripts/build-xrefs.mjs path/to/cross_references.txt
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const BOOKS = ['Gen','Exod','Lev','Num','Deut','Josh','Judg','Ruth','1Sam','2Sam','1Kgs','2Kgs','1Chr','2Chr','Ezra','Neh','Esth','Job','Ps','Prov','Eccl','Song','Isa','Jer','Lam','Ezek','Dan','Hos','Joel','Amos','Obad','Jonah','Mic','Nah','Hab','Zeph','Hag','Zech','Mal','Matt','Mark','Luke','John','Acts','Rom','1Cor','2Cor','Gal','Eph','Phil','Col','1Thess','2Thess','1Tim','2Tim','Titus','Phlm','Heb','Jas','1Pet','2Pet','1John','2John','3John','Jude','Rev'];
const idx = Object.fromEntries(BOOKS.map((b, i) => [b, i]));
const parse = (s) => { const [b, c, v] = s.split('.'); return idx[b] === undefined ? null : [idx[b], +c, +v]; };

const MAX_PER_VERSE = 10, MIN_VOTES = 3;
const rows = readFileSync(process.argv[2], 'utf8').split('\n').slice(1).filter(Boolean);
const byBook = BOOKS.map(() => ({}));
for (const line of rows) {
  const [from, to, votes] = line.split('\t');
  if (+votes < MIN_VOTES) continue;
  const f = parse(from); const [t1, t2] = to.split('-');
  const a = parse(t1); if (!f || !a) continue;
  let ref = `${a[0]}.${a[1]}.${a[2]}`;
  const b = t2 && parse(t2);
  if (b && b[0] === a[0] && b[1] === a[1] && b[2] > a[2]) ref += `-${b[2]}`;
  (byBook[f[0]][`${f[1]}:${f[2]}`] ||= []).push([+votes, ref]);
}
mkdirSync('public/data/xref', { recursive: true });
let total = 0;
byBook.forEach((m, i) => {
  const out = {};
  for (const [k, list] of Object.entries(m)) { out[k] = list.sort((x, y) => y[0] - x[0]).slice(0, MAX_PER_VERSE).map(x => x[1]); total += out[k].length; }
  writeFileSync(`public/data/xref/${i}.json`, JSON.stringify(out));
});
console.log('wrote', total, 'refs');
