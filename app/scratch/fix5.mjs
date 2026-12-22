import fs from 'node:fs';
const f = 'apps/web/src/app/pages/public2.ts';
const lines = fs.readFileSync(f, 'utf8').split('\n');
let fixed = 0;
for (let i = 0; i < lines.length; i++) {
  const m = /^(\s*)template: (<.*>),\s*$/.exec(lines[i]);
  if (m && !lines[i].includes('`')) { lines[i] = `${m[1]}template: \`${m[2]}\`,`; fixed++; }
}
fs.writeFileSync(f, lines.join('\n'));
console.log('single-line templates fixed:', fixed, 'ticks:', (lines.join('\n').match(/`/g) ?? []).length);
