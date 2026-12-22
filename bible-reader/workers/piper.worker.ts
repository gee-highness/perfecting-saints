/// <reference lib="webworker" />
// Piper (VITS) neural TTS on-device: espeak-ng phonemizer (WASM) + ONNX Runtime. Much faster than real time on phones.
import * as ort from 'onnxruntime-web/wasm';

const ctx = self as unknown as DedicatedWorkerGlobalScope;
const BASE = import.meta.env.BASE_URL || '/bible/';
ort.env.wasm.wasmPaths = BASE + 'ort/';

let loaded: { key: string; session: ort.InferenceSession; cfg: any } | null = null;
let factoryPromise: Promise<any> | null = null;
const getFactory = () => (factoryPromise ||= fetch(BASE + 'piper/piper_phonemize.js').then(r => r.text()).then(code => new Function(`${code}\n;return createPiperPhonemize;`)()));

const phonemize = async (text: string, espeakVoice: string): Promise<number[]> => {
  const factory = await getFactory();
  return new Promise<number[]>((resolve, reject) => {
    let settled = false;
    factory({
      print: (line: string) => { if (settled) return; try { const ids = JSON.parse(line).phoneme_ids; settled = true; resolve(ids); } catch { /* not the JSON line */ } },
      printErr: () => { /* harmless espeak notices */ },
      locateFile: (name: string) => `${BASE}piper/${name}`,
    }).then((m: any) => {
      m.callMain(['-l', espeakVoice, '--input', JSON.stringify([{ text }]), '--espeak_data', BASE + 'espeak-ng-data']);
      if (!settled) reject(new Error('No phonemes produced'));
    }).catch(reject);
  });
};

const fetchVoiceFile = async (url: string) => {
  const hit = await caches.match(url);
  if (hit) return hit;
  const res = await fetch(url);               // bundled (native) voice files are served from the app itself
  if (!res.ok) throw new Error('Voice is not available');
  return res;
};

const loadVoice = async (key: string, modelUrl: string, configUrl: string) => {
  if (loaded?.key === key) return loaded;
  const [m, c] = await Promise.all([fetchVoiceFile(modelUrl), fetchVoiceFile(configUrl)]);
  const cfg = await c.json();
  const session = await ort.InferenceSession.create(new Uint8Array(await m.arrayBuffer()), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  loaded = { key, session, cfg }; return loaded;
};

// One job at a time: concurrent phonemizer instances (each loads ~18 MB of language data) would crawl.
let chain: Promise<void> = Promise.resolve();
ctx.onmessage = (e: MessageEvent) => { chain = chain.then(() => handle(e.data)); };

const handle = async (m: any) => {
  try {
    if (m.type === 'warmup') { await loadVoice(m.voiceId, m.modelUrl, m.configUrl); await getFactory(); ctx.postMessage({ type: 'ready', id: m.id }); return; }
    const t0 = performance.now();
    const { session, cfg } = await loadVoice(m.voiceId, m.modelUrl, m.configUrl);
    const tp = performance.now();
    const ids = await phonemize(m.text, cfg.espeak.voice);
    const phonemeMs = performance.now() - tp;
    const inf = cfg.inference || {};
    const feeds: Record<string, ort.Tensor> = {
      input: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
      input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
      scales: new ort.Tensor('float32', Float32Array.from([inf.noise_scale ?? 0.667, (inf.length_scale ?? 1) / (m.speed || 1), inf.noise_w ?? 0.8]), [3]),
    };
    if (Object.keys(cfg.speaker_id_map || {}).length) feeds.sid = new ort.Tensor('int64', BigInt64Array.from([0n]), [1]);
    const out = await session.run(feeds);
    const audio = Float32Array.from(out.output.data as Float32Array);
    ctx.postMessage({ type: 'audio', id: m.id, audio, sampleRate: cfg.audio.sample_rate, genMs: performance.now() - t0, phonemeMs }, [audio.buffer]);
  } catch (err: any) {
    ctx.postMessage({ type: 'error', id: m.id, message: String(err?.message || err) });
  }
};
