import fs from 'node:fs';
const f = 'apps/web/src/app/pages/member1.ts';
let t = fs.readFileSync(f, 'utf8');
t = t.split('(/me/events/${e.id}/rsvp, {').join('(`/me/events/${e.id}/rsvp`, {');
t = t.split('(/me/events/${ev.id}/rsvp, {').join('(`/me/events/${ev.id}/rsvp`, {');
fs.writeFileSync(f, t);
console.log('member1 backticks:', (t.match(/`/g) ?? []).length);
