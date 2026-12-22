import { NeuralAudio, NeuralStatus } from './neuralEngine';

// The on-device natural voice: Piper VITS voices, many times faster than real time even on phones.
// Native builds ship the default voice inside the app; on the web the voice downloads once (~63 MB) and is cached.
export const VOICE_BUNDLED = import.meta.env.VITE_BUNDLED_VOICE === '1';
const HF = 'https://huggingface.co/rhasspy/piper-voices/resolve/main';
const CACHE = 'piper-voices';
const INSTALLED_KEY = 'bible-reader-piper-installed';
const BASE = import.meta.env.BASE_URL || '/bible/';
const RUNTIME_FILES = ['piper/piper_phonemize.js', 'piper/piper_phonemize.wasm', 'piper/piper_phonemize.data', 'ort/ort-wasm-simd-threaded.mjs', 'ort/ort-wasm-simd-threaded.wasm'].map(f => BASE + f);

/** Both voices ship with the app in a 4x smaller int8-weight form (see scripts/quantize-voice.py): ~16 MB each. */
export interface PiperVoice { key: string; label: string; gender: 'Female' | 'Male'; accent: 'US' | 'UK'; path: string; sizeMB: number; hosted?: boolean; }
const v = (key: string, label: string, gender: 'Female' | 'Male', accent: 'US' | 'UK', hosted = false): PiperVoice => {
  const [loc, name, quality] = key.split('-'); const lang = loc.split('_')[0];
  return { key, label, gender, accent, hosted, sizeMB: hosted ? 16 : 63, path: `${lang}/${loc}/${name}/${quality}/${key}` };
};
export const DEFAULT_VOICE = 'en_US-lessac-medium';
export const PIPER_VOICES: PiperVoice[] = [
  v('en_US-lessac-medium', 'Lessac', 'Female', 'US', true),
  v('en_US-ryan-medium', 'Ryan', 'Male', 'US', true),
];

const urls = (voice: PiperVoice) => voice.hosted
  ? { model: `${BASE}voices/${voice.key}.int8w.onnx`, config: `${BASE}voices/${voice.key}.onnx.json` }
  : { model: `${HF}/${voice.path}.onnx`, config: `${HF}/${voice.path}.onnx.json` };

const installedList = (): string[] => { try { return JSON.parse(localStorage.getItem(INSTALLED_KEY) || '[]'); } catch { return []; } };
const saveInstalled = (l: string[]) => { try { localStorage.setItem(INSTALLED_KEY, JSON.stringify(l)); } catch { /* ignore */ } };

type Listener = (s: { status: NeuralStatus; progress: number; error?: string }) => void;

class PiperEngine {
  status: NeuralStatus = 'idle'; progress = 0; error?: string;
  private worker: Worker | null = null;
  private pending = new Map<number, { res: (a: any) => void; rej: (e: Error) => void }>();
  private nextId = 1;
  private listeners = new Set<Listener>();

  subscribe(fn: Listener) { this.listeners.add(fn); fn(this.snapshot()); return () => { this.listeners.delete(fn); }; }
  private snapshot() { return { status: this.status, progress: this.progress, error: this.error }; }
  private emit() { const s = this.snapshot(); this.listeners.forEach(l => l(s)); }

  /** Is this voice usable right now (bundled in the app, or downloaded earlier)? */
  isInstalled(key: string) { return (VOICE_BUNDLED && !!PIPER_VOICES.find(x => x.key === key)?.hosted) || installedList().includes(key); }
  installed() { return PIPER_VOICES.filter(x => this.isInstalled(x.key)).map(x => x.key); }
  hasAnyVoice() { return VOICE_BUNDLED || installedList().length > 0; }

  private ensureWorker() {
    if (this.worker) return this.worker;
    const w = new Worker(new URL('../workers/piper.worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent) => {
      const m = e.data; const p = this.pending.get(m.id); if (!p) return; this.pending.delete(m.id);
      if (m.type === 'error') p.rej(new Error(m.message)); else p.res(m);
    };
    w.onerror = (e) => { this.pending.forEach(p => p.rej(new Error(e.message || 'Voice engine crashed'))); this.pending.clear(); this.worker?.terminate(); this.worker = null; };
    this.worker = w; return w;
  }
  private call(msg: any): Promise<any> { const w = this.ensureWorker(); const id = this.nextId++; return new Promise((res, rej) => { this.pending.set(id, { res, rej }); w.postMessage({ ...msg, id }); }); }

  /** Loads the voice into memory so the first sentence starts quickly. */
  async warmup(key: string) {
    const voice = PIPER_VOICES.find(x => x.key === key) || PIPER_VOICES[0]; const u = urls(voice);
    this.status = 'downloading'; this.emit();
    try { await this.call({ type: 'warmup', voiceId: voice.key, modelUrl: u.model, configUrl: u.config }); this.status = 'ready'; this.progress = 1; }
    catch (e: any) { this.status = 'error'; this.error = e.message; }
    this.emit();
  }

  async download(key: string): Promise<void> {
    const voice = PIPER_VOICES.find(x => x.key === key); if (!voice) throw new Error('Unknown voice');
    const u = urls(voice); this.status = 'downloading'; this.progress = 0; this.error = undefined; this.emit();
    try {
      const cache = await caches.open(CACHE);
      const cfg = await fetch(u.config); if (!cfg.ok) throw new Error(`Voice config HTTP ${cfg.status}`); await cache.put(u.config, cfg);
      const res = await fetch(u.model); if (!res.ok || !res.body) throw new Error(`Voice download HTTP ${res.status}`);
      const total = Number(res.headers.get('Content-Length')) || voice.sizeMB * 1e6; const reader = res.body.getReader(); const chunks: Uint8Array[] = []; let got = 0;
      for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); got += value.length; this.progress = Math.min(0.99, got / total); this.emit(); }
      await cache.put(u.model, new Response(new Blob(chunks), { headers: { 'Content-Type': 'application/octet-stream' } }));
      // The speech runtime (phonemizer + ONNX) must be cached too, or the voice would not work offline.
      await Promise.all(RUNTIME_FILES.map(f => fetch(f).then(r => { if (!r.ok) throw new Error(`Could not fetch ${f}`); return r.arrayBuffer(); })));
      saveInstalled([...new Set([...installedList(), key])]);
      this.status = 'ready'; this.progress = 1; this.emit();
    } catch (e: any) { this.status = 'error'; this.error = e.message || 'Download failed'; this.emit(); throw e; }
  }

  async remove(key: string) {
    const voice = PIPER_VOICES.find(x => x.key === key); if (!voice) return; const u = urls(voice);
    const cache = await caches.open(CACHE); await Promise.all([cache.delete(u.model), cache.delete(u.config)]);
    saveInstalled(installedList().filter(k => k !== key)); this.status = 'idle'; this.emit();
  }

  async generate(key: string, text: string, speed: number): Promise<NeuralAudio> {
    const voice = PIPER_VOICES.find(x => x.key === key) || PIPER_VOICES[0]; const u = urls(voice);
    const m = await this.call({ type: 'generate', voiceId: voice.key, modelUrl: u.model, configUrl: u.config, text, speed });
    return { audio: m.audio, sampleRate: m.sampleRate, genMs: m.genMs };
  }
}

export const piperEngine = new PiperEngine();
if (typeof window !== 'undefined') (window as any).__piperEngine = piperEngine;
