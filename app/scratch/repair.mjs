import fs from 'node:fs';

const files = [
  'apps/web/src/app/pages/admin1.ts',
  'apps/web/src/app/pages/admin2.ts',
  'apps/web/src/app/pages/member1.ts',
  'apps/web/src/app/pages/member2.ts',
  'apps/web/src/app/pages/member3.ts',
  'apps/web/src/app/pages/public2.ts',
];

for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const lines = src.split('\n');
  let fixed = 0;
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    // single-line template:   template: <...>,
    let m = /^(\s*)template: (<.*>),\s*$/.exec(ln);
    if (m && !ln.includes('`')) {
      lines[i] = `${m[1]}template: \`${m[2]}\`,`;
      fixed++;
      continue;
    }
    // multi-line template:   template:   (newline) ... </...>,  then  })
    m = /^(\s*)template:\s*$/.exec(ln);
    if (m) {
      // find the closing line: a line ending with ',' whose next non-empty line is '})'
      let j = i + 1;
      let end = -1;
      for (; j < lines.length; j++) {
        if (/,\s*$/.test(lines[j]) && /^\s*\}\)\s*$/.test(lines[j + 1] ?? '')) { end = j; break; }
        if (/^\s*\}\)\s*$/.test(lines[j])) { end = j - 1; break; }
      }
      if (end < 0) { console.error('could not find end of template at', f, i + 1); continue; }
      lines[i] = `${m[1]}template: \``;
      if (/,\s*$/.test(lines[end])) {
        lines[end] = lines[end].replace(/,\s*$/, '`,');
      } else {
        // end is the '})' line: insert closing backtick+comma before it
        lines.splice(end, 0, '`,');
      }
      fixed++;
    }
  }
  fs.writeFileSync(f, lines.join('\n'));
  const out = fs.readFileSync(f, 'utf8');
  const ticks = (out.match(/`/g) ?? []).length;
  console.log(`${f}: repaired ${fixed} templates, backticks now ${ticks} (${ticks % 2 === 0 ? 'balanced' : 'UNBALANCED'})`);
}
