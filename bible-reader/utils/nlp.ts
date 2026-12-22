
import { applyPronunciation } from './pronunciation';

export type SegmentType = 'narrator' | 'quote' | 'holy_quote';

export interface SpeechSegment {
  text: string;
  type: SegmentType;
  pauseAfter: number; // milliseconds
}

// Keywords that indicate a divine speaker might be following
const HOLY_INDICATORS = ['Lord', 'God', 'Jesus', 'Christ', 'Spirit', 'Father', 'Son', 'Jehovah', 'Yahweh'];
const SPEAKING_VERBS = ['said', 'spoke', 'answered', 'replied', 'commanded', 'cried', 'called'];

export const processVerseForSpeech = (text: string, pronounce = true): SpeechSegment[] => {
  if (!text) return [];

  // 1. Pronunciation (skipped for neural voices, which phonemize names well on their own)
  const phoneticText = pronounce ? applyPronunciation(text) : text;

  // 2. Split by quotes, keeping delimiters
  // Regex: Split by double quotes (" or “ or ”)
  const segments = phoneticText.split(/([“"”].*?[”"“])/g);

  const speechSegments: SpeechSegment[] = [];
  
  // Track context from previous segment to guess speaker
  let lastNarratorText = "";

  segments.forEach((segment, index) => {
    const cleanSegment = segment.trim();
    if (!cleanSegment) return;

    // Detect if this is a quote
    const isQuote = /^["“]/.test(cleanSegment);
    const textToSpeak = cleanSegment.replace(/["“”]/g, '').trim();

    if (!textToSpeak) return;

    let type: SegmentType = 'narrator';
    let pauseAfter = 0;

    if (isQuote) {
        // Simple Heuristic: Check the last narrator segment for holy indicators + speaking verbs
        // e.g. "And Jesus said unto them,"
        const recentContext = lastNarratorText.slice(-50); // Look at last 50 chars
        const hasHolyName = HOLY_INDICATORS.some(name => recentContext.includes(name));
        const hasSpeakingVerb = SPEAKING_VERBS.some(verb => recentContext.toLowerCase().includes(verb));
        
        if (hasHolyName && hasSpeakingVerb) {
            type = 'holy_quote';
        } else {
            type = 'quote';
        }
    } else {
        lastNarratorText = cleanSegment;
    }

    // Punctuation pausing logic
    if (/[.!?;:]$/.test(textToSpeak)) {
        pauseAfter = 400; // Strong pause for sentences
    } else if (/,$/.test(textToSpeak)) {
        pauseAfter = 200; // Short pause for commas
    } else {
        pauseAfter = 50; // Micro pause between chunks
    }

    speechSegments.push({
        text: textToSpeak,
        type,
        pauseAfter
    });
  });

  return speechSegments;
};
