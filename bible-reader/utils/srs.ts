import { MemoryCard } from '../types';

// Leitner boxes: days until the next review after a correct answer.
export const BOX_DAYS = [0, 1, 3, 7, 16, 35];
const DAY = 86400000;

/** Returns the updated card after a review. A miss drops it back to box 0 (due again today). */
export const reviewCard = (card: MemoryCard, correct: boolean, now = Date.now()): MemoryCard => {
  if (!correct) return { ...card, box: 0, streak: 0, due: now };
  const box = Math.min(card.box + 1, BOX_DAYS.length - 1);
  return { ...card, box, streak: card.streak + 1, due: now + BOX_DAYS[box] * DAY };
};

export const dueCards = (cards: MemoryCard[], now = Date.now()) => cards.filter(c => c.due <= now).sort((a, b) => a.due - b.due);

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

/** Word-level similarity 0..1 between what the user typed and the real verse (order-aware via LCS). */
export const similarity = (typed: string, actual: string): number => {
  const a = norm(typed).split(' ').filter(Boolean), b = norm(actual).split(' ').filter(Boolean);
  if (!b.length) return 0;
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
  return dp[a.length][b.length] / Math.max(b.length, a.length);
};

/** Hides a growing share of words (by box) for "fill in the blanks" practice. */
export const blankOut = (text: string, level: number): string => {
  const words = text.split(' ');
  const share = [0.25, 0.4, 0.55, 0.7, 0.85, 1][Math.min(level, 5)];
  return words.map((w, i) => ((i * 7 + 3) % 10) / 10 < share && w.replace(/\W/g, '').length > 2 ? '_'.repeat(Math.min(w.replace(/\W/g, '').length, 8)) : w).join(' ');
};
