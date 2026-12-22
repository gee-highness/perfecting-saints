// Copies the ONNX runtime (plain WASM build) and the Piper phonemizer assets to public/ so the natural voice works offline.
import { cpSync, mkdirSync, existsSync } from 'node:fs';

const ort = 'node_modules/onnxruntime-web/dist';
if (existsSync(ort)) {
  mkdirSync('public/ort', { recursive: true });
  for (const f of ['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) cpSync(`${ort}/${f}`, `public/ort/${f}`);
} else console.warn('[copy-ort] onnxruntime-web not installed, skipping');

const piper = 'node_modules/@diffusionstudio/piper-wasm/build';
if (existsSync(piper)) {
  mkdirSync('public/piper', { recursive: true });
  for (const f of ['piper_phonemize.js', 'piper_phonemize.wasm', 'piper_phonemize.data']) cpSync(`${piper}/${f}`, `public/piper/${f}`);
} else console.warn('[copy-ort] piper-wasm not installed, skipping');
console.log('[copy-ort] done');
