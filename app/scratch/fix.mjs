import fs from 'node:fs';
const E = [
  // admin1
  ['admin1', "(/admin/users?q=${encodeURIComponent(this.q.trim())}${this.role ? '&role=' + this.role : ''});", "(`/admin/users?q=${encodeURIComponent(this.q.trim())}${this.role ? '&role=' + this.role : ''}`);"],
  ['admin1', "(/admin/users/${this.u()!.id}/reset-password)", "(`/admin/users/${this.u()!.id}/reset-password`)"],
  ['admin1', "(/admin/visitors${this.stage ? '?stage=' + this.stage : ''})", "(`/admin/visitors${this.stage ? '?stage=' + this.stage : ''}`)"],
  ['admin1', "(/admin/visitors/${id})", "(`/admin/visitors/${id}`)"],
  ['admin1', "patch(/admin/visitors/${this.id()}, {", "patch(`/admin/visitors/${this.id()}`, {"],
  ['admin1', "(/admin/visitors/${this.id()}/contact, {", "(`/admin/visitors/${this.id()}/contact`, {"],
  ['admin1', "this.toast.ok(${r.childName ?? 'Child'} checked out)", "this.toast.ok(`${r.childName ?? 'Child'} checked out`)"],
  ['admin1', "patch(/admin/rosters/${id}, {", "patch(`/admin/rosters/${id}`, {"],
  ['admin1', "return https://wa.me/${(b.cell ?? '').replace(/^\\+/, '')}?text=${encodeURIComponent(Happy birthday from Perfecting Saints! We thank God for you.)};", "return `https://wa.me/${(b.cell ?? '').replace(/^\\+/, '')}?text=${encodeURIComponent(`Happy birthday from Perfecting Saints! We thank God for you.`)}`;"],
  // admin2
  ['admin2', "start: ${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}, end: '' }", "start: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`, end: '' }"],
  ['admin2', 'confirm(Delete "${r.title}" and its RSVPs?)', 'confirm(`Delete "${r.title}" and its RSVPs?`)'],
  ['admin2', "(/admin/events/${this.route.snapshot.queryParamMap.get('id')}/rsvps)", "(`/admin/events/${this.route.snapshot.queryParamMap.get('id')}/rsvps`)"],
  ['admin2', 'confirm(Delete "${s.title}"?)', 'confirm(`Delete "${s.title}"?`)'],
  ['admin2', 'confirm(Delete "${a.title}"?)', 'confirm(`Delete "${a.title}"?`)'],
  ['admin2', "(/admin/inbox/${id}/reply, {", "(`/admin/inbox/${id}/reply`, {"],
  // member1
  ['member1', ": In ${n} days; }", ": `In ${n} days`; }"],
  ['member1', "(/me/events/${e.id}/rsvp, {", "(`/me/events/${e.id}/rsvp`, {"],
  ['member1', "(/me/events/${ev.id}/rsvp, {", "(`/me/events/${ev.id}/rsvp`, {"],
  ['member1', "const ics = BEGIN:VCALENDAR", "const ics = `BEGIN:VCALENDAR"],
  ['member1', "END:VCALENDAR;", "END:VCALENDAR`;"],
  ['member1', "(/plans/${first.id}/today)", "(`/plans/${first.id}/today`)"],
  ['member1', "(/plans/${p.id}/progress, {", "(`/plans/${p.id}/progress`, {"],
  ['member1', "(/plans/${p.id}/today)", "(`/plans/${p.id}/today`)"],
  ['member1', "del(/me/journal/${j.id})", "del(`/me/journal/${j.id}`)"],
  // member2
  ['member2', "(/groups/${id}/join)", "(`/groups/${id}/join`)"],
  ['member2', "(/prayer/${p.id}/pray)", "(`/prayer/${p.id}/pray`)"],
  ['member2', "post(/me/notifications/${n.id}/read)", "post(`/me/notifications/${n.id}/read`)"],
  ['member2', '=> <rect x="${ox * c}"', '=> `<rect x="${ox * c}"'],
  ['member2', 'fill="#14163A"/>;\n', 'fill="#14163A"/>`;\n'],
  ['member2', 'r += <rect x="${i * c}"', 'r += `<rect x="${i * c}"'],
  ['member2', 'fill="#14163A"/>; }', 'fill="#14163A"/>`; }'],
  ['member2', 'return <svg width="168"', 'return `<svg width="168"'],
  ['member2', '${r}</svg>;', '${r}</svg>`;'],
  // member3
  ['member3', "(/threads/${this.threadId})", "(`/threads/${this.threadId}`)"],
  ['member3', "(/threads/${this.threadId}/messages, {", "(`/threads/${this.threadId}/messages`, {"],
  // public2
  ['public2', "(/public/events${this.tab() === 'past' ? '?past=1' : ''})", "(`/public/events${this.tab() === 'past' ? '?past=1' : ''}`)"],
  ['public2', "(/public/events/${this.route.snapshot.paramMap.get('slug')})", "(`/public/events/${this.route.snapshot.paramMap.get('slug')}`)"],
  ['public2', "encodeURIComponent(${this.e().title} - Perfecting Saints)", "encodeURIComponent(`${this.e().title} - Perfecting Saints`)"],
  ['public2', "? https://www.youtube.com/embed/${m[1]} : s.videoUrl", "? `https://www.youtube.com/embed/${m[1]}` : s.videoUrl"],
  // bible-embed
  ['bible-embed', "const url = /bible/?${params.toString()};", "const url = `/bible/?${params.toString()}`;"],
  ['bible-embed', "const text = data.text ?? ${data.ref ?? 'Bible'} - Perfecting Saints;", "const text = data.text ?? `${data.ref ?? 'Bible'} - Perfecting Saints`;"],
];
const dir = 'apps/web/src/app/pages/';
const paths = { admin1: dir + 'admin1.ts', admin2: dir + 'admin2.ts', member1: dir + 'member1.ts', member2: dir + 'member2.ts', member3: dir + 'member3.ts', public2: dir + 'public2.ts', 'bible-embed': 'apps/web/src/app/ui/bible-embed.ts' };
const text = {};
for (const k of Object.keys(paths)) text[k] = fs.readFileSync(paths[k], 'utf8');
let misses = 0;
for (const [k, old, neu] of E) {
  const n = text[k].split(old).length - 1;
  if (n !== 1) { console.log(`MISS/COUNT ${k} (${n}x): ${old.slice(0, 80)}`); misses++; continue; }
  text[k] = text[k].replace(old, neu);
}
// generic comment damage fixes
for (const k of Object.keys(text)) {
  text[k] = text[k].replace(/\{ \/ ignore \*\/ \}/g, '{ /* ignore */ }');
  text[k] = text[k].replace(/catch \{ \/ ignore \*\/ \}/g, 'catch { /* ignore */ }');
  text[k] = text[k].replace(/(={3,}) \/\n/g, '$1 */\n');
}
for (const k of Object.keys(paths)) fs.writeFileSync(paths[k], text[k]);
console.log('misses:', misses);
// residual scan
for (const k of Object.keys(paths)) {
  const t = fs.readFileSync(paths[k], 'utf8');
  let inTpl = false; const bad = [];
  t.split('\n').forEach((l, i) => {
    for (const ch of l) if (ch === '`') inTpl = !inTpl;
    if (!inTpl && /\$\{/.test(l)) bad.push(i + 1);
    if (/\/\s+ignore|\/[*][^\n]*[^*]\/\s*$/.test(l)) bad.push('c' + (i + 1));
  });
  console.log(k, bad.length ? 'RESIDUAL ' + bad.join(',') : 'clean', 'ticks', (t.match(/`/g) ?? []).length);
}
