import fs from 'node:fs';
const R = (f, oldS, newS) => { const p = 'apps/web/src/app/' + f; let t = fs.readFileSync(p, 'utf8'); if (!t.includes(oldS)) { console.log('MISS', f, oldS.slice(0, 60)); return; } t = t.replace(oldS, newS); fs.writeFileSync(p, t); console.log('ok', f); };
R('app.routes.ts', "import('./pages/public3').then((m) => m.StateOfflinePage)", "import('./pages/public3').then((m) => m.StateOfflinePage)");
// StateOfflinePage / PublicBiblePage live in their own files:
R('app.routes.ts', "loadComponent: () => import('./pages/public3').then((m) => m.StateOfflinePage)", "loadComponent: () => import('./ui/public-bible').then((m) => m.PublicBiblePage)");
R('pages/member2.ts', "import { DatePipe } from '@angular/common';", "import { DatePipe } from '@angular/common';\nimport { DomSanitizer } from '@angular/platform-browser';");
R('pages/public2.ts', "import { DatePipe, DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';", "import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';\nimport { DatePipe } from '@angular/common';");
R('ui/bible-embed.ts', "void this.api.post(/plans/reader/progress, { plan: data.plan, day: data.day, done: data.done !== false, refs: data.ref ? [data.ref] : [] }).catch(() => undefined);", "void this.api.post(`/plans/reader/progress`, { plan: data.plan, day: data.day, done: data.done !== false, refs: data.ref ? [data.ref] : [] }).catch(() => undefined);");
