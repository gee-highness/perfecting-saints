// Shared helpers for generating Perfecting Saints artboards
const CSS = '/_blob/484d7613a8741cfce743222e21d23705';
const FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;700;800&family=Figtree:wght@400;500;600;700&display=swap">';
const IC = {
  cal: 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z',
  play: 'M8 5l11 7-11 7z', heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  users: 'M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5M14 15c3 0 8 1 8 5',
  pin: 'M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  bank: 'M3 10l9-6 9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 7h6',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', phone: 'M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
  down: 'M12 4v11M7 11l5 5 5-5M5 20h14', check: 'M5 12l5 5 9-10', arrow: 'M5 12h14M13 6l6 6-6 6',
  mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4',
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 4-6 8-6s8 2 8 6',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4', plus: 'M12 5v14M5 12h14',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM19 14v6M14 20h3',
  chart: 'M4 20V10M10 20V4M16 20v-8M22 20H2', sliders: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M8 15v4',
  cash: 'M3 7h18v10H3zM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  image: 'M4 6h4l2-2h4l2 2h4v13H4zM12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', mega: 'M3 11v3l12 5V6zM15 8h3a3 3 0 0 1 0 6h-3M6 15l1 5h3',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  out: 'M9 4H5v16h4M16 8l4 4-4 4M20 12H9', x: 'M6 6l12 12M18 6L6 18', filter: 'M4 5h16l-6 8v6l-4-2v-4z',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z', chev: 'M9 6l6 6-6 6',
  back: 'M15 6l-6 6 6 6', wifi: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
  share: 'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6',
};
const ic = (n, s = 20, c = 'currentColor') => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const ph = (t) => `<span class="ph">[${t}]</span>`;
const pill = (t, tone = '') => `<span class="pill ${tone}">${t}</span>`;
const btn = (t, href = '#', k = 'flame', x = '') => `<a class="btn btn-${k} ${x}" href="${href}">${t}</a>`;
const initials = (n) => n.split(' ').map((w) => w[0]).slice(0, 2).join('');
const av = (n, cls = '') => `<div class="av ${cls}" aria-hidden="true">${initials(n)}</div>`;
const pic = (label, style = '') => `<div class="pic" style="${style}">${label}</div>`;
const field = (label, id, type = 'text', placeholder = '', hint = '') => `<div class="field"><label class="lbl" for="${id}">${label}</label><input class="in" id="${id}" type="${type}" placeholder="${placeholder}">${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
const area = (label, id, placeholder = '', hint = '') => `<div class="field"><label class="lbl" for="${id}">${label}</label><textarea class="ta" id="${id}" placeholder="${placeholder}"></textarea>${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
const sel = (label, id, opts) => `<div class="field"><label class="lbl" for="${id}">${label}</label><select class="sel" id="${id}">${opts.map((o) => `<option>${o}</option>`).join('')}</select></div>`;
const chk = (id, label, checked = false) => `<label class="chk" for="${id}"><input type="checkbox" id="${id}"${checked ? ' checked' : ''}><span>${label}</span></label>`;
const radio = (name, id, label, checked = false) => `<label class="chk" for="${id}"><input type="radio" name="${name}" id="${id}"${checked ? ' checked' : ''}><span>${label}</span></label>`;
const consent = (id) => chk(id, 'I agree that Perfecting Saints may store and use my details to contact me, as described in the <a href="Privacy.dc.html" style="color: var(--indigo)">privacy notice (POPIA)</a>.');
const evrow = (d, m, t, meta, b = '<a class="btn btn-ghost btn-sm" href="Events.dc.html">RSVP</a>') => `<div class="li"><div class="datebox"><b>${d}</b><span>${m}</span></div><div class="sp"><div class="h4">${t}</div><div class="sm muted">${meta}</div></div>${b}</div>`;
const tbl = (heads, rows) => `<div class="tblwrap"><table class="tbl"><thead><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const stat = (num, lab, extra = '') => `<div class="stat"><span class="lab">${lab}</span><span class="num">${num}</span>${extra}</div>`;
const chart = (vals, labels, hi = -1, max = 150) => { const m = Math.max(...vals); return `<div class="chart">${vals.map((v, i) => `<div><span>${v}</span><i class="${i === hi ? 'hi' : ''}" style="height: ${Math.round((v / m) * max)}px"></i><span>${labels[i]}</span></div>`).join('')}</div>`; };
const qr = (seed = 7, s = 168) => {
  const n = 21, c = s / n; let x = seed; const rnd = () => { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; };
  const fin = (ox, oy) => `<rect x="${ox * c}" y="${oy * c}" width="${7 * c}" height="${7 * c}" fill="#14163A"/><rect x="${(ox + 1) * c}" y="${(oy + 1) * c}" width="${5 * c}" height="${5 * c}" fill="#fff"/><rect x="${(ox + 2) * c}" y="${(oy + 2) * c}" width="${3 * c}" height="${3 * c}" fill="#14163A"/>`;
  let r = fin(0, 0) + fin(14, 0) + fin(0, 14);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if ((i < 8 && j < 8) || (i > 12 && j < 8) || (i < 8 && j > 12)) continue; if (rnd() > 0.52) r += `<rect x="${i * c}" y="${j * c}" width="${c}" height="${c}" fill="#14163A"/>`; }
  return `<div class="qr"><svg width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" role="img" aria-label="Sample QR code">${r}</svg></div>`;
};
const doc = ({ title, w, h, body }) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
<link rel="stylesheet" href="${CSS}">
</head>
<body>
<x-dc>
<helmet>
${FONT}
<style>body{margin:0}</style>
</helmet>
${body}
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() { return {}; }
}
</script>
</body>
</html>
`;
// public page shell: header + body + footer
const pub = (active, body) => `<div class="page">\n<dc-import name="SiteHeader" active="${active}" hint-size="100%,68px"></dc-import>\n${body}\n<dc-import name="SiteFooter" hint-size="100%,360px"></dc-import>\n</div>`;
const hero = (eyebrow, title, lead, extra = '') => `<section class="phero"><div class="wrap col" style="gap: 14px"><span class="eyebrow">${eyebrow}</span><h1 class="h1" style="font-size: clamp(36px, 5vw, 60px)">${title}</h1><p class="lead">${lead}</p>${extra}</div></section>`;
const sec = (inner, cls = 'sec') => `<section class="${cls}"><div class="wrap">${inner}</div></section>`;
// phone shell
const TABS = [['home', 'Home', 'MemberHome'], ['cal', 'Events', 'MyEvents'], ['book', 'Word', 'Plan'], ['users', 'Community', 'Community'], ['user', 'Me', 'Profile']];
const phone = (active, title, body, opts = {}) => `<div class="phone">
<div class="ph-top">${opts.back ? `<a href="${opts.back}.dc.html" aria-label="Back" style="color: var(--text); display: flex; min-height: 44px; align-items: center">${ic('back', 24)}</a>` : ''}<h1 class="sp">${title}</h1>${opts.right || ''}</div>
<div class="ph-body">${body}</div>
${active === null ? '' : `<nav class="tabs" aria-label="App">${TABS.map(([i, l, f]) => `<a class="tab ${active === l ? 'on' : ''}" href="${f}.dc.html">${ic(i, 24)}<span>${l}</span></a>`).join('')}</nav>`}
</div>`;
// admin shell
const NAV = [
  ['', [['grid', 'Dashboard', 'AdminDash']]],
  ['People', [['users', 'Members', 'Members'], ['user', 'Visitors', 'Visitors'], ['heart', 'Prayer requests', 'PrayerMod'], ['users', 'Groups', 'AdminGroups'], ['heart', 'Care requests', 'CareRequests'], ['star', 'Volunteers', 'Volunteers'], ['star', 'Birthdays', 'Birthdays']]],
  ['Services', [['qr', 'Attendance', 'Attendance'], ['users', 'Kids check-in', 'KidsStation'], ['list', 'Rosters', 'Rosters']]],
  ['Content', [['cal', 'Events', 'AdminEvents'], ['play', 'Sermons', 'AdminSermons'], ['mega', 'Announcements', 'Announce'], ['mail', 'Messages', 'Compose'], ['mail', 'Inbox', 'Inbox'], ['star', 'Testimonies', 'TestimonyMod'], ['image', 'Media library', 'Media'], ['edit', 'Pages', 'Content']]],
  ['Church', [['cash', 'Finance records', 'Finance'], ['chart', 'Reports', 'Reports'], ['shield', 'Users and roles', 'Roles'], ['lock', 'Data requests', 'DataRequests'], ['list', 'Audit log', 'AuditLog'], ['file', 'Backups', 'Backups'], ['sliders', 'Settings', 'Settings']]],
];
const adm = (active, title, actions, body) => `<div class="adm">
<aside class="adm-side" aria-label="Admin menu">
<div class="brand" style="padding: 4px 12px 16px; font-size: 18px"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 3.5 4.5 5.5 4.5 10a4.5 4.5 0 0 1-9 0c0-2 1-3.2 2-4.2.2 1.2.8 2 1.6 2.4C11.2 7.4 10.8 4.6 12 2z" fill="#F29A2E"/></svg>Perfecting Saints</div>
${NAV.map(([g, items]) => `${g ? `<div class="sgrp">${g}</div>` : ''}${items.map(([i, l, f]) => `<a class="si ${active === l ? 'on' : ''}" href="${f}.dc.html">${ic(i, 18)}${l}</a>`).join('')}`).join('')}
<div class="sp"></div>
<div class="row-s" style="padding: 12px; gap: 10px; border-top: 1px solid rgba(255,255,255,.15)"><div class="av" style="background: #2C3190; color: #fff">PS</div><div><div style="color: #fff; font-weight: 700; font-size: 14px">Church admin</div><a class="xs" href="Main.dc.html" style="color: #C9CBE8">View website</a></div></div>
</aside>
<main class="adm-main">
<div class="adm-top"><h1>${title}</h1><span class="pill gray">Sample data</span><div class="sp"></div>${actions || ''}</div>
${body}
</main>
</div>`;
module.exports = { CSS, FONT, IC, ic, ph, pill, btn, av, pic, field, area, sel, chk, radio, consent, evrow, tbl, stat, chart, qr, doc, pub, hero, sec, phone, adm, initials };
