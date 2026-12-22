import fs from 'node:fs';
const files = {
  'app.routes.ts': 'apps/web/src/app/app.routes.ts',
  'member2.ts': 'apps/web/src/app/pages/member2.ts',
  'public2.ts': 'apps/web/src/app/pages/public2.ts',
  'bible-embed.ts': 'apps/web/src/app/ui/bible-embed.ts',
};
for (const [k, f] of Object.entries(files)) {
  console.log('==', k, '==');
  const t = fs.readFileSync(f, 'utf8');
  // show the important lines
  if (k === 'app.routes.ts') console.log(t.split('\n').filter((l) => l.includes('StateOfflinePage') || l.includes('PublicBiblePage')).join('\n'));
  if (k === 'member2.ts') console.log(t.split('\n').slice(315, 336).join('\n'));
  if (k === 'public2.ts') console.log(t.split('\n').slice(0, 6).join('\n'));
  if (k === 'bible-embed.ts') console.log(t.split('\n').slice(80, 100).join('\n'));
}
