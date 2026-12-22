import fs from 'node:fs';
import path from 'node:path';
const root = 'apps/web/src/app';
function walk(dir) { const out = []; for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) out.push(...walk(p)); else if (p.endsWith('.ts')) out.push(p); } return out; }
for (const f of walk(root)) {
  const t = fs.readFileSync(f, 'utf8');
  let inTpl = false; const bad = [];
  for (let i = 0; i < t.length; i++) {
    if (t[i] === '`') inTpl = !inTpl;
    if (!inTpl && t[i] === '$' && t[i + 1] === '{' && t[i - 1] !== '\\') {
      const line = t.slice(0, i).split('\n').length;
      bad.push(line + ': ' + t.slice(Math.max(0, i - 40), i + 20).replace(/\n/g, ' '));
    }
  }
  if (bad.length) console.log(f + '\n   ' + bad.slice(0, 15).join('\n   '));
}
