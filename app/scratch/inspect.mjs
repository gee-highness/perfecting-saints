import fs from 'node:fs';
const f = 'apps/web/src/app/pages/member1.ts';
const t = fs.readFileSync(f, 'utf8');
const i = t.indexOf('template:');
console.log(JSON.stringify(t.slice(i - 40, i + 120)));
const j = t.indexOf('export class MemberHomePage');
console.log('--- end of template region ---');
console.log(JSON.stringify(t.slice(j - 160, j + 20)));
console.log('mojibake', (t.match(/Â|â€|Ã/g) ?? []).length, 'middot count', (t.match(/·/g) ?? []).length);
// count "*/" occurrences
console.log('star-slash', (t.match(/\*\//g) ?? []).length, 'slash-star', (t.match(/\/\*/g) ?? []).length);
// check CRLF
console.log('CRLF', (t.match(/\r\n/g) ?? []).length, 'LF', (t.match(/(?<!\r)\n/g) ?? []).length);
