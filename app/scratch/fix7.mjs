import fs from 'node:fs';
const f = 'apps/web/src/app/pages/public2.ts';
const lines = fs.readFileSync(f, 'utf8').split('\n');
let fixed = 0;
for (let i = 0; i < lines.length; i++) {
  if (!/^\s*template: <app-/.test(lines[i])) continue;
  // find the end line: the next line ending with ',' that has the closing tag
  let end = -1;
  for (let j = i; j < lines.length && j < i + 12; j++) {
    if (/,\s*$/.test(lines[j]) && /<\/(app-phero|app-section|div)>\s*,?\s*$/.test(lines[j])) { end = j; break; }
  }
  if (end < 0) { console.log('no end for line', i + 1); continue; }
  lines[i] = lines[i].replace(/^(\s*)template: /, '$1template: `');
  lines[end] = lines[end].replace(/,\s*$/, '`,');
  fixed++;
  console.log('fixed block', i + 1, '-', end + 1);
}
fs.writeFileSync(f, lines.join('\n'));
console.log('fixed', fixed, 'ticks', (lines.join('\n').match(/`/g) ?? []).length);
