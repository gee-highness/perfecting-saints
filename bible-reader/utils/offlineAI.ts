
import { ChapterContent, ChapterInsight } from '../types';

const STOP_WORDS = new Set([
  'the', 'and', 'of', 'to', 'that', 'in', 'he', 'shall', 'unto', 'for', 'i', 'his', 'a', 'lord', 'they', 'be', 'is', 'him', 'not', 'them', 'it', 'with', 'all', 'thou', 'thy', 'was', 'god', 'my', 'me', 'said', 'but', 'ye', 'at', 'have', 'will', 'from', 'as', 'are', 'on', 'by', 'this', 'who', 'which', 'man', 'so', 'their', 'out', 'up', 'thee', 'there', 'one', 'when', 'what', 'hath', 'go', 'come', 'do', 'did', 'had', 'say', 'came', 'see', 'lo'
]);

const JOY_WORDS = new Set(['joy', 'rejoice', 'glad', 'blessed', 'praise', 'love', 'grace', 'mercy', 'hope', 'peace', 'light', 'glory', 'sing', 'save', 'salvation']);
const SOMBER_WORDS = new Set(['woe', 'sin', 'death', 'fear', 'wrath', 'cry', 'weep', 'perish', 'blood', 'evil', 'darkness', 'mourn', 'enemy', 'sword', 'fire']);

export const analyzeChapter = (content: ChapterContent): ChapterInsight => {
  const fullText = content.verses.map(v => v.text).join(' ');
  const words = fullText.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "").split(/\s+/);
  
  // 1. Word Count & Reading Time (Avg reading speed ~200 wpm)
  const wordCount = words.length;
  const readingTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));

  // 2. Keyword Extraction (Frequency Map)
  const frequency: Record<string, number> = {};
  let maxFreq = 0;
  let joyfulCount = 0;
  let somberCount = 0;

  words.forEach(word => {
    if (word.length > 2 && !STOP_WORDS.has(word)) {
      frequency[word] = (frequency[word] || 0) + 1;
      if (frequency[word] > maxFreq) maxFreq = frequency[word];
    }
    
    if (JOY_WORDS.has(word)) joyfulCount++;
    if (SOMBER_WORDS.has(word)) somberCount++;
  });

  // Get top 5 keywords
  const keywords = Object.entries(frequency)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([word]) => word.charAt(0).toUpperCase() + word.slice(1));

  // 3. Sentiment Heuristic
  let sentiment: ChapterInsight['sentiment'] = 'Neutral';
  if (joyfulCount > somberCount + 2) sentiment = 'Joyful';
  else if (somberCount > joyfulCount + 2) sentiment = 'Somber';
  else if (keywords.includes('Commandment') || keywords.includes('Law') || keywords.includes('Thou')) sentiment = 'Instructional';

  return {
    readingTimeMinutes,
    keywords,
    sentiment,
    wordCount
  };
};
