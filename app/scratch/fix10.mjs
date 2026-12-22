import fs from 'node:fs';
const R = (f, oldS, newS) => { const p = 'apps/web/src/app/' + f; let t = fs.readFileSync(p, 'utf8'); if (!t.includes(oldS)) { console.log('MISS', f, oldS.slice(0, 70)); return; } t = t.replace(oldS, newS); fs.writeFileSync(p, t); console.log('ok', f); };
// routes: state-offline back to public3; /bible to ui/public-bible
R('app.routes.ts', "{ path: 'state-offline', loadComponent: () => import('./ui/public-bible').then((m) => m.PublicBiblePage), title: 'Offline' }", "{ path: 'state-offline', loadComponent: () => import('./pages/public3').then((m) => m.StateOfflinePage), title: 'Offline' }");
R('app.routes.ts', "{ path: 'bible', loadComponent: () => import('./pages/public3').then((m) => m.PublicBiblePage), title: 'Bible' }", "{ path: 'bible', loadComponent: () => import('./ui/public-bible').then((m) => m.PublicBiblePage), title: 'Bible' }");
// member2: qrSvg should be plain string, sanitize with innerHTML binding (SafeHtml) — use SafeHtml signal
R('pages/member2.ts', "readonly qrSvg = signal('');", "readonly qrSvg = signal<import('@angular/platform-browser').SafeHtml>('');");
