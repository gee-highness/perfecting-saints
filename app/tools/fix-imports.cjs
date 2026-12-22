// One-off codemod: adds missing Angular standalone imports (icons, shared UI, pipes, FormsModule, RouterLink)
// to every @Component in apps/web/src based on what its template actually uses.
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', 'apps', 'web', 'src', 'app');

const SELECTOR_MAP = {
  'app-icon': { cls: 'IconComponent', from: 'core/icons' },
  'app-mark': { cls: 'MarkComponent', from: 'core/icons' },
  'app-loading': { cls: 'LoadingComponent', from: 'ui/shared' },
  'app-empty': { cls: 'EmptyComponent', from: 'ui/shared' },
  'app-err': { cls: 'ErrorComponent', from: 'ui/shared' },
  'app-section': { cls: 'SectionComponent', from: 'ui/shared' },
  'app-avatar': { cls: 'AvatarComponent', from: 'ui/shared' },
  'app-state-page': { cls: 'StatePageComponent', from: 'ui/shared' },
  'app-phero': { cls: 'PageHero', from: 'ui/shared' },
  'app-adm-head': { cls: 'AdminHeadComponent', from: 'pages/admin-kit' },
  'app-adm-table': { cls: 'AdminTableComponent', from: 'pages/admin-kit' },
  'app-adm-form': { cls: 'AdminFormComponent', from: 'pages/admin-kit' },
  'app-simple-form': { cls: 'SimpleFormComponent', from: 'pages/public3' },
  'app-bible-embed': { cls: 'BibleEmbedComponent', from: 'ui/bible-embed' },
};

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (p.endsWith('.ts') && !p.endsWith('.spec.ts')) out.push(p);
  }
  return out;
}

function relImport(fromFile, targetNoExt) {
  // targetNoExt like 'core/icons' relative to src/app; compute relative from the file's folder.
  const fromDir = path.dirname(fromFile).split(path.sep);
  const appDir = ROOT.split(path.sep);
  const baseIdx = fromDir.length; // absolute
  const target = path.join(ROOT, targetNoExt).split(path.sep);
  let i = 0;
  while (i < fromDir.length && i < target.length - 1 && fromDir[i] === target[i]) i++;
  const up = fromDir.length - i;
  const rel = (up ? '../'.repeat(up) : './') + target.slice(i).join('/');
  return rel;
}

let changedFiles = 0;
for (const file of walk(ROOT)) {
  let src = fs.readFileSync(file, 'utf8');
  const original = src;
  // Names defined in this file (local components) don't need an import statement.
  const localClasses = new Set([...src.matchAll(/export class (\w+)/g)].map((m) => m[1]));

  const neededAtFile = new Map(); // cls -> import path (relative specifier)
  let anyChange = false;

  // Find every @Component({ ... }) decorator block
  const blocks = [...src.matchAll(/@Component\(\{/g)];
  // Process from the last to the first so indices stay valid
  for (let bi = blocks.length - 1; bi >= 0; bi--) {
    const start = blocks[bi].index;
    const exportIdx = src.indexOf('export class', start);
    if (exportIdx < 0) continue;
    let block = src.slice(start, exportIdx);
    const tplStart = block.indexOf('template:');
    if (tplStart < 0) continue;
    const tick = block.indexOf('`', tplStart);
    const endTick = block.indexOf('`', tick + 1);
    if (tick < 0 || endTick < 0) continue;
    const tpl = block.slice(tick, endTick);

    const need = new Set();
    for (const [sel, info] of Object.entries(SELECTOR_MAP)) {
      if (tpl.includes('<' + sel)) need.add(info.cls + '|' + info.from);
    }
    if (/\|\s*date\b/.test(tpl)) need.add('DatePipe|@angular/common');
    if (/\|\s*number\b/.test(tpl)) need.add('DecimalPipe|@angular/common');
    if (/ngModel/.test(tpl)) need.add('FormsModule|@angular/forms');
    if (/routerLink/.test(tpl)) need.add('RouterLink|@angular/router');
    if (/\[ngClass\]|\[class\./.test(tpl)) need.add('NgClass|@angular/common');
    if (/ngStyle/.test(tpl)) need.add('NgStyle|@angular/common');
    if (/\[formGroup\]|formControlName/.test(tpl)) need.add('ReactiveFormsModule|@angular/forms');

    // Parse existing imports array in the block
    const impMatch = block.match(/imports:\s*\[([^\]]*)\]/);
    let existing = impMatch ? impMatch[1].split(',').map((s) => s.trim()).filter(Boolean) : [];
    const added = [];
    for (const item of need) {
      const [cls, from] = item.split('|');
      if (localClasses.has(cls)) continue;
      if (!existing.includes(cls)) {
        added.push(cls);
        existing.push(cls);
        if (from.startsWith('@angular/')) {
          // nothing at file level to add here; handled below
          neededAtFile.set(cls, from);
        } else if (!localClasses.has(cls)) {
          const absTarget = path.join(ROOT, from);
          if (!fs.existsSync(absTarget + '.ts')) continue;
          const spec = relImport(file, from);
          neededAtFile.set(cls, spec);
        }
      }
    }
    if (added.length) {
      anyChange = true;
      if (impMatch) {
        const newArr = `imports: [${existing.join(', ')}]`;
        block = block.slice(0, impMatch.index) + newArr + block.slice(impMatch.index + impMatch[0].length);
      } else {
        // insert after standalone: true,
        block = block.replace(/standalone:\s*true,?/, (m) => (m.trim().endsWith(',') ? m : m + ',') + `\n  imports: [${existing.join(', ')}],`);
      }
      src = src.slice(0, start) + block + src.slice(exportIdx);
    }
  }

  if (anyChange) {
    // Add missing top-level import statements
    const lines = src.split('\n');
    for (const [cls, spec] of neededAtFile) {
      const specifier = spec.startsWith('@angular/') ? spec : spec;
      const re = new RegExp(`import\\s*\\{[^}]*\\b${cls}\\b[^}]*\\}\\s*from\\s*['"]${specifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"]`);
      if (re.test(src)) continue;
      // If there is an existing import from the same specifier, merge into it
      const same = new RegExp(`import\\s*\\{([^}]*)\\}\\s*from\\s*['"]${specifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"]`);
      const m = src.match(same);
      if (m) {
        const names = m[1].split(',').map((s) => s.trim()).filter(Boolean);
        names.push(cls);
        src = src.replace(m[0], `import { ${names.join(', ')} } from '${specifier}'`);
      } else {
        // insert after the last import line
        const lastImport = [...src.matchAll(/^import .*;$/gm)].pop();
        const idx = lastImport ? lastImport.index + lastImport[0].length : 0;
        src = src.slice(0, idx) + `\nimport { ${cls} } from '${specifier}';` + src.slice(idx);
      }
    }
  }

  if (src !== original) {
    fs.writeFileSync(file, src);
    changedFiles++;
    console.log('updated', path.relative(ROOT, file));
  }
}
console.log('files changed:', changedFiles);
