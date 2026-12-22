import fs from 'node:fs';
import path from 'node:path';
const root = 'apps/web/src/app';
function walk(dir) { const out = []; for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) out.push(...walk(p)); else if (p.endsWith('.ts')) out.push(p); } return out; }
for (const f of walk(root)) {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  lines.forEach((l, i) => {
    if (/\/\s+ignore\s+\*\//.test(l)) console.log(`${f}:${i + 1} COMMENT-A ${JSON.stringify(l.trim())}`);
    if (/\/\*[^\n]*\/\s*$/.test(l) && !/\/\*[^\n]*\*\/\s*$/.test(l)) console.log(`${f}:${i + 1} COMMENT-B ${JSON.stringify(l.trim().slice(0, 90))}`);
    if (/[\u00c2\u00c3]|â€/.test(l)) console.log(`${f}:${i + 1} MOJIBAKE ${JSON.stringify(l.trim().slice(0, 90))}`);
  });
}
