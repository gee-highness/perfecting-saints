import fs from 'node:fs';
const dir = 'apps/web/src/app/pages/';
// 1. admin1 volunteers template
let a1 = fs.readFileSync(dir + 'admin1.ts', 'utf8');
const oldT = `template: <app-adm-head title="Volunteer applications"><span class="pill gray">Safety checks</span></app-adm-head>
  <app-adm-table title="applications" endpoint="/admin/volunteers" [searchable]="false" [columns]="cols" [rowActions]="actions"></app-adm-table>,`;
const newT = 'template: `<app-adm-head title="Volunteer applications"><span class="pill gray">Safety checks</span></app-adm-head>\n  <app-adm-table title="applications" endpoint="/admin/volunteers" [searchable]="false" [columns]="cols" [rowActions]="actions"></app-adm-table>`,';
if (!a1.includes(oldT)) console.log('admin1 template not found');
else { a1 = a1.replace(oldT, newT); fs.writeFileSync(dir + 'admin1.ts', a1); console.log('admin1 fixed'); }
// 2. public2 regex
let p2 = fs.readFileSync(dir + 'public2.ts', 'utf8');
const oldR = "const m = /(?:youtube.com/(?:watch\\?v=|embed/)|youtu.be/|facebook.com/[^/]+/videos/)([\\w-]+)/.exec(s.videoUrl);";
const newR = "const m = /(?:youtube\\.com\\/(?:watch\\?v=|embed\\/)|youtu\\.be\\/|facebook\\.com\\/[^/]+\\/videos\\/)([\\w-]+)/.exec(s.videoUrl);";
if (!p2.includes(oldR)) console.log('public2 regex not found');
else { p2 = p2.replace(oldR, newR); fs.writeFileSync(dir + 'public2.ts', p2); console.log('public2 regex fixed'); }
