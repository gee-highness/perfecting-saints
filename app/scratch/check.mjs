import fs from 'node:fs';
import path from 'node:path';
const root = 'apps/web/src/app';
function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (p.endsWith('.ts')) out.push(p);
  }
  return out;
}
for (const f of walk(root)) {
  const t = fs.readFileSync(f, 'utf8');
  const mojibake = (t.match(/Â|â€|Ã/g) ?? []).length;
  const brokenTpl = (t.match(/template:\s*\n/g) ?? []).length;
  const ticks = (t.match(/`/g) ?? []).length;
  // suspicious: backtick-less template expressions like ${...} outside backticks, or "* /" or " / ignore"
  const orphanDollar = (t.match(/(?<!`)[^\n]{0,20}\$\{[^}]*\}[^\n]{0,20}/g) ?? []).filter((s) => !s.includes('`')).length;
  const badComment = (t.match(/\/\s+ignore\s+\*\//g) ?? []).length + (t.match(/\/\*\s*=+[^\n]*[^*/]\/\n/g) ?? []).length;
  if (mojibake || brokenTpl || ticks % 2 || orphanDollar || badComment)
    console.log(`${f}  mojibake=${mojibake} brokenTpl=${brokenTpl} ticks=${ticks}${ticks % 2 ? '!' : ''} orphanDollar=${orphanDollar} badComment=${badComment}`);
}
