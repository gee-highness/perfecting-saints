import fs from 'node:fs';
// add StateOfflinePage to public3 if missing
const p3 = 'apps/web/src/app/pages/public3.ts';
let t = fs.readFileSync(p3, 'utf8');
if (!t.includes('class StateOfflinePage')) {
  t += `\n\n@Component({\n  selector: 'app-state-offline',\n  standalone: true,\n  imports: [StatePageComponent],\n  template: \`<app-state-page code="Offline" heading="You are offline" text="Check your connection. Pages you already opened will sync when you are back online." tone="warn"></app-state-page>\`,\n})\nexport class StateOfflinePage {}\n`;
  fs.writeFileSync(p3, t);
  console.log('added StateOfflinePage');
} else console.log('already present');
// also check public-bible exported name
const pb = fs.readFileSync('apps/web/src/app/ui/public-bible.ts', 'utf8');
console.log('PublicBiblePage in public-bible:', pb.includes('class PublicBiblePage'));
