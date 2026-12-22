import { describe, it, expect } from 'vitest';
import { buildVerseItems, buildChapterItems, cleanForSpeech } from '../utils/speechText';
import { processVerseForSpeech } from '../utils/nlp';

describe('speech text pipeline', () => {
  it('strips marks that voices stumble over', () => {
    expect(cleanForSpeech('In the [beginning] ¶ God — created')).toBe('In the beginning God, created');
  });

  it('skips respelling for neural voices but keeps it for device voices', () => {
    expect(processVerseForSpeech('Aaron came', false)[0].text).toContain('Aaron');
    expect(processVerseForSpeech('Aaron came', true)[0].text).toContain('Air-on');
  });

  it('marks verse boundaries exactly once per verse', () => {
    const items = buildVerseItems({ verse: 3, text: 'And God said, "Let there be light." And there was light.' });
    expect(items.filter(i => i.verseStart)).toHaveLength(1);
    expect(items.filter(i => i.verseEnd)).toHaveLength(1);
    expect(items.every(i => i.verse === 3)).toBe(true);
  });

  it('detects words of Christ for a distinct voice', () => {
    const items = buildVerseItems({ verse: 1, text: 'And Jesus said unto them, "Follow me, and I will make you fishers of men."' });
    expect(items.some(i => i.type === 'holy_quote')).toBe(true);
  });

  it('starts at the requested verse and can announce the chapter', () => {
    const items = buildChapterItems([{ verse: 1, text: 'One.' }, { verse: 2, text: 'Two.' }], 2, 'Genesis, chapter 1.');
    expect(items[0].verse).toBe(0);
    expect(items.slice(1).every(i => i.verse === 2)).toBe(true);
  });
});
