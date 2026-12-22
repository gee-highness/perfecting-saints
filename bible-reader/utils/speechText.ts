import { Verse } from '../types';
import { processVerseForSpeech, SegmentType } from './nlp';

export interface NeuralItem {
  verse: number;          // 0 = announcement (e.g. "Genesis, chapter 1")
  text: string;
  type: SegmentType;
  pauseAfter: number;     // ms, before preset scaling
  verseStart: boolean;
  verseEnd: boolean;
}

/** Strip scholarly/typographic marks that voices would stumble over. */
export const cleanForSpeech = (raw: string): string =>
  raw
    .replace(/[\[\]{}*¶‹›]/g, '')
    .replace(/\s*[—–]\s*/g, ', ')
    .replace(/\s*;\s*/g, '; ')
    .replace(/\s+/g, ' ')
    .trim();

const MIN_CHUNK = 24;

/** Turn a verse into speakable chunks. Short fragments are merged so the voice keeps natural phrasing. */
export const buildVerseItems = (verse: Verse): NeuralItem[] => {
  const segs = processVerseForSpeech(cleanForSpeech(verse.text), false);
  const merged: { text: string; type: SegmentType; pauseAfter: number }[] = [];
  for (const s of segs) {
    const prev = merged[merged.length - 1];
    if (prev && prev.type === s.type && (prev.text.length < MIN_CHUNK || s.text.length < MIN_CHUNK) && prev.text.length + s.text.length < 300) {
      prev.text = `${prev.text} ${s.text}`;
      prev.pauseAfter = s.pauseAfter;
    } else {
      merged.push({ ...s });
    }
  }
  return merged.map((m, i) => ({
    verse: verse.verse,
    text: m.text,
    type: m.type,
    pauseAfter: m.pauseAfter,
    verseStart: i === 0,
    verseEnd: i === merged.length - 1,
  }));
};

export const buildChapterItems = (
  verses: Verse[],
  startVerse: number,
  announce?: string
): NeuralItem[] => {
  const items: NeuralItem[] = [];
  if (announce) {
    items.push({ verse: 0, text: announce, type: 'narrator', pauseAfter: 700, verseStart: false, verseEnd: false });
  }
  for (const v of verses) {
    if (v.verse < startVerse) continue;
    items.push(...buildVerseItems(v));
  }
  return items;
};
