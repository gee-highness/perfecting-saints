// WCAG contrast audit for every theme. Usage: node scripts/check-contrast.mjs
import { readFileSync } from 'node:fs';
const src = readFileSync('themes.ts', 'utf8');
const lum = (h) => { const n = parseInt(h.slice(1), 16); return [16, 8, 0].map((s, i) => { const c = ((n >> s) & 255) / 255; return (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722][i]; }).reduce((a, b) => a + b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
let fail = 0;
for (const block of src.split(/\n\s*\{\s*\n\s*id:/).slice(1)) {
  const id = block.match(/^\s*'([^']+)'/)[1];
  const c = (k) => block.match(new RegExp(`'--${k}':\\s*'(#[0-9a-fA-F]{6})'`))?.[1];
  const bg = c('bg-color'), text = c('text-color'), muted = c('text-color-muted'), acc = c('accent-color'), accT = c('accent-text-color');
  const checks = [['text', text, bg, 4.5], ['muted', muted, bg, 4.5], ['accent', acc, bg, 3], ['on-accent', accT, acc, 4.5]];
  for (const [n, f, b, min] of checks) { if (!f || !b) continue; const r = ratio(f, b); if (r < min) { fail++; console.log(`FAIL ${id} ${n} ${r.toFixed(2)} < ${min}  (${f} on ${b})`); } }
}
console.log(fail ? `${fail} failures` : 'all themes pass');
process.exit(fail ? 1 : 0);
