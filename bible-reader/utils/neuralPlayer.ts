import { NeuralAudio } from './neuralEngine';
import { NeuralItem } from './speechText';

export interface PlayerOptions {
  /** Renders one chunk of speech (runs on-device). */
  synth: (item: NeuralItem) => Promise<NeuralAudio>;
  punctuationScale: number;
  verseDelay: number;
}

export interface PlayerCallbacks {
  onVerse: (verse: number) => void;
  onVerseDone: (verse: number) => void;
  onBuffering: (buffering: boolean) => void;
  onRtf?: (rtf: number) => void;
  onEnd: () => void;
  onError: (msg: string) => void;
}

const FAST_LOOKAHEAD = 3;
const SLOW_LOOKAHEAD = 6; // devices slower than real time buffer further ahead to minimise stalls

/** Plays synthesized chunks gaplessly with look-ahead buffering. Output goes through an <audio> element so
 *  lock-screen / media-session controls and background playback behave like a real audio app. */
export class NeuralPlayer {
  private ctx: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private token = 0;
  private paused = false;
  private resumeWaiters: (() => void)[] = [];
  private currentSource: AudioBufferSourceNode | null = null;
  /** Smoothed real-time factor: seconds of compute per second of audio (<1 = faster than real time). */
  rtf = 0;

  constructor(private cb: PlayerCallbacks) {}

  private ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AC();
      const dest = this.ctx.createMediaStreamDestination();
      this.dest = dest;
      this.audioEl = new Audio();
      this.audioEl.srcObject = dest.stream;
    }
    return this.ctx;
  }
  private dest: MediaStreamAudioDestinationNode | null = null;

  async start(items: NeuralItem[], o: PlayerOptions) {
    this.stop();
    const my = ++this.token;
    this.paused = false;
    const ctx = this.ensureCtx();
    await ctx.resume();
    await this.audioEl!.play().catch(() => {});

    const cache = new Map<number, Promise<NeuralAudio>>();
    const fetchIdx = (i: number) => {
      if (i >= items.length || cache.has(i)) return;
      const it = items[i];
      cache.set(i, o.synth(it));
    };

    try {
      for (let i = 0; i < items.length; i++) {
        if (my !== this.token) return;
        const look = this.rtf > 0.85 ? SLOW_LOOKAHEAD : FAST_LOOKAHEAD;
        for (let k = 0; k <= look; k++) fetchIdx(i + k);
        const it = items[i];

        let audio: NeuralAudio;
        const p = cache.get(i)!;
        const t = setTimeout(() => my === this.token && this.cb.onBuffering(true), 250);
        try { audio = await p; } finally { clearTimeout(t); if (my === this.token) this.cb.onBuffering(false); }
        cache.delete(i);
        if (audio.genMs) { const f = audio.genMs / 1000 / (audio.audio.length / audio.sampleRate); this.rtf = this.rtf ? this.rtf * 0.6 + f * 0.4 : f; this.cb.onRtf?.(this.rtf); }
        if (my !== this.token) return;
        await this.waitIfPaused(my);
        if (my !== this.token) return;

        if (it.verseStart && it.verse > 0) this.cb.onVerse(it.verse);
        await this.playBuffer(audio, my);
        if (my !== this.token) return;

        let pause = it.pauseAfter * o.punctuationScale;
        if (it.verseEnd) pause += o.verseDelay;
        if (it.verseEnd && it.verse > 0) this.cb.onVerseDone(it.verse);
        await this.sleep(pause, my);
        if (my !== this.token) return;
      }
      if (my === this.token) this.cb.onEnd();
    } catch (e: any) {
      if (my === this.token) this.cb.onError(String(e?.message || e));
    }
  }

  private playBuffer(a: NeuralAudio, my: number) {
    return new Promise<void>((resolve) => {
      const ctx = this.ctx!;
      const buf = ctx.createBuffer(1, a.audio.length, a.sampleRate);
      const data = buf.getChannelData(0);
      data.set(a.audio);
      // Short fades remove clicks at chunk edges.
      const fade = Math.min(Math.floor(a.sampleRate * 0.008), data.length >> 1);
      for (let i = 0; i < fade; i++) { const g = i / fade; data[i] *= g; data[data.length - 1 - i] *= g; }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.dest!);
      src.onended = () => { if (this.currentSource === src) this.currentSource = null; resolve(); };
      this.currentSource = src;
      if (my !== this.token) return resolve();
      src.start();
    });
  }

  private async sleep(ms: number, my: number) {
    const end = performance.now() + ms;
    while (performance.now() < end) {
      if (my !== this.token) return;
      await this.waitIfPaused(my);
      await new Promise(r => setTimeout(r, Math.min(60, Math.max(0, end - performance.now()))));
    }
  }

  private waitIfPaused(my: number) {
    if (!this.paused || my !== this.token) return Promise.resolve();
    return new Promise<void>(r => this.resumeWaiters.push(r));
  }

  pause() { this.paused = true; this.ctx?.suspend(); }
  resume() {
    this.paused = false;
    this.ctx?.resume();
    const w = this.resumeWaiters; this.resumeWaiters = []; w.forEach(f => f());
  }
  get isPaused() { return this.paused; }

  stop() {
    this.token++;
    this.paused = false;
    try { this.currentSource?.stop(); } catch { /* already stopped */ }
    this.currentSource = null;
    this.audioEl?.pause();
    this.ctx?.resume().catch(() => {});
    const w = this.resumeWaiters; this.resumeWaiters = []; w.forEach(f => f());
  }
}
