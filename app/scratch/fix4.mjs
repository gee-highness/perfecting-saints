import fs from 'node:fs';
const f = 'apps/web/src/app/pages/admin1.ts';
let t = fs.readFileSync(f, 'utf8');
const lines = t.split('\n');
// find the Birthdays template: line starts with "template: <app-adm-head title=\"Birthdays"
let start = lines.findIndex((l) => l.startsWith('template: <app-adm-head title="Birthdays'));
if (start < 0) { console.log('birthdays template not found'); process.exit(1); }
// find its closing: a line that is "  }," or "  }`," — the one right after </div></div><
let end = start;
for (let i = start + 1; i < lines.length; i++) { if (/^\s*\},?\s*$/.test(lines[i]) && /<\/div><\/div>|\},?$/.test(lines[i - 1]) && /<\/div>/.test(lines[i - 1])) { end = i; break; } }
console.log('start', start + 1, 'end', end + 1, JSON.stringify(lines[end]));
// Convert: replace first line prefix and last line suffix
lines[start] = lines[start].replace(/^template: /, 'template: `');
lines[end] = lines[end].replace(/\},?\s*$/, '}`,');
fs.writeFileSync(f, lines.join('\n'));
console.log('fixed birthdays template');
