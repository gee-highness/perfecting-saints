import fs from 'node:fs';
for (const f of ['apps/web/src/app/pages/member1.ts', 'apps/web/src/app/pages/member2.ts', 'apps/web/src/app/pages/admin1.ts', 'apps/web/src/app/pages/public2.ts']) {
  const t = fs.readFileSync(f, 'utf8');
  const bad = t.match(/\/\*[^\n]*[^*/]\n/g) ?? [];
  console.log(f, 'bad comments:', bad.length, bad.slice(0, 3).map((s) => JSON.stringify(s)));
  const tpl = t.match(/template:\s*\n/g) ?? [];
  console.log('  template breaks:', tpl.length);
  const lines = t.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (/^template:\s*$/.test(lines[i])) console.log('  template at line', i + 1, 'next:', JSON.stringify(lines[i + 1].slice(0, 70)));
  }
}
