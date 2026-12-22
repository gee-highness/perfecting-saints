import fs from 'node:fs';
const files = ['apps/web/src/app/pages/admin1.ts','apps/web/src/app/pages/admin2.ts','apps/web/src/app/pages/member1.ts','apps/web/src/app/pages/member2.ts','apps/web/src/app/pages/member3.ts','apps/web/src/app/pages/public2.ts','apps/web/src/app/ui/bible-embed.ts'];
for (const f of files) {
  const t = fs.readFileSync(f, 'utf8');
  const lines = t.split('\n');
  let inTpl = false;
  lines.forEach((l, i) => {
    for (let k = 0; k < l.length; k++) if (l[k] === '`') inTpl = !inTpl;
    if (!inTpl && /\$\{/.test(l)) console.log(`${f}:${i + 1} :: ${l}`);
  });
}
