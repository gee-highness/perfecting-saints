import { Verse } from '../types';
import { buildChapterItems, NeuralItem } from './speechText';
import { NeuralAudio } from './neuralEngine';

export interface ExportOptions { synth: (item: NeuralItem) => Promise<NeuralAudio>; punctuationScale: number; verseDelay: number; }

const encodeWav = (samples: Float32Array, rate: number): Blob => {
  const buf = new ArrayBuffer(44 + samples.length * 2); const v = new DataView(buf);
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + samples.length * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  w(36, 'data'); v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 0x7fff, true);
  return new Blob([buf], { type: 'audio/wav' });
};

/** Renders a whole chapter with the natural voice into a WAV file, entirely on-device. */
export const exportChapterWav = async (book: string, chapter: number, verses: Verse[], o: ExportOptions, onProgress: (p: number) => void, signal?: { cancelled: boolean }): Promise<Blob> => {
  const items = buildChapterItems(verses, 1, `${book}, chapter ${chapter}.`);
  const parts: Float32Array[] = []; let rate = 24000, total = 0;
  for (let i = 0; i < items.length; i++) {
    if (signal?.cancelled) throw new Error('cancelled');
    const it = items[i];
    const a = await o.synth(it);
    rate = a.sampleRate; parts.push(a.audio); total += a.audio.length;
    const gap = Math.round(((it.pauseAfter * o.punctuationScale) + (it.verseEnd ? o.verseDelay : 0)) / 1000 * rate);
    parts.push(new Float32Array(gap)); total += gap;
    onProgress((i + 1) / items.length);
  }
  const all = new Float32Array(total); let off = 0; parts.forEach(p => { all.set(p, off); off += p.length; });
  return encodeWav(all, rate);
};
