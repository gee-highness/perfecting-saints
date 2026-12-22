import fs from 'node:fs';
const files = ['apps/web/src/app/ui/shared.ts','apps/web/src/app/ui/public-bible.ts','apps/web/src/app/layout/member-shell.ts','apps/web/src/app/layout/admin-shell.ts','apps/web/src/app/layout/public-layout.ts','apps/web/src/app/pages/public.ts','apps/web/src/app/pages/public2.ts','apps/web/src/app/pages/public3.ts','apps/web/src/app/pages/member-auth.ts','apps/web/src/app/pages/member1.ts','apps/web/src/app/pages/member2.ts','apps/web/src/app/pages/member3.ts','apps/web/src/app/pages/admin-kit.ts','apps/web/src/app/pages/admin1.ts','apps/web/src/app/pages/admin2.ts','apps/web/src/app/pages/admin3.ts'];
const fixes = [
  // shared: phero uses RouterLink
  ['apps/web/src/app/ui/shared.ts', "imports: [IconComponent],", "imports: [IconComponent, RouterLink],"],
  // remove ActivatedRoute/Router from imports arrays (they are services, not components)
  [/imports: \[([^\]]*)\]/g, (m, g) => 'imports: [' + g.split(',').map((s) => s.trim()).filter((s) => s && !['ActivatedRoute', 'Router', 'DomSanitizer'].includes(s)).join(', ') + ']'],
];
function apply(f, fn) {
  const p = f; let t = fs.readFileSync(p, 'utf8');
  const before = t;
  t = fn(t);
  if (t !== before) { fs.writeFileSync(p, t); console.log('changed', f); }
}
// 1) shared RouterLink
apply(fixes[0][0], (t) => t.replace(fixes[0][1], fixes[0][2]));
// 2) strip services from imports arrays for all files
for (const f of files.slice(1)) apply(f, (t) => t.replace(/imports: \[([^\]]*)\]/g, (m, g) => 'imports: [' + g.split(',').map((s) => s.trim()).filter((s) => s && !['ActivatedRoute', 'Router', 'DomSanitizer', 'DatePipe', 'DecimalPipe'].includes(s)).join(', ') + ']'));
// 3) IconComponent where app-icon is used
for (const f of files) {
  const t = fs.readFileSync(f, 'utf8');
  if (t.includes('<app-icon') && !/imports: \[[^\]]*IconComponent/.test(t)) {
    let u = t.replace(/imports: \[/, 'imports: [IconComponent, ');
    if (!u.includes("IconComponent } from '../core/icons'") && !u.includes('IconComponent,') && !u.includes('IconComponent }')) u = u.replace(/^(import .*\n)/, "$1import { IconComponent } from '../core/icons';\n");
    fs.writeFileSync(f, u); console.log('added IconComponent import to', f);
  }
}
