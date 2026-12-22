
import React from 'react';

export interface LogEntry {
  timestamp: string;
  message: string;
}

export interface Verse {
  verse: number;
  text: string;
}

export interface Chapter {
  chapter: number;
  verses: Verse[];
}

export interface Book {
  name:string;
  chapters: Chapter[];
}

export interface BibleBook {
    name: string;
    chapters: number;
}

export interface ChapterContent {
    book: string;
    chapter: number;
    verses: Verse[];
}

export interface SearchResult {
    book: string;
    chapter: number;
    verse: number;
    text: string;
    versionId: string;
    versionName:string;
}

export interface BibleVersion {
    id: string;
    name: string;
    /** ISO 639-3 code, e.g. 'eng', 'spa' (library translations) */
    language?: string;
    dir?: 'ltr' | 'rtl';
    license?: string;
    /** 'ao' = downloaded from the Free Use Bible API library */
    source?: 'ao';
}

export interface ChapterProgress {
    highest: number;
    completed: boolean;
}

export interface ReadingProgress {
    [bookName: string]: {
        [chapter: number]: number | ChapterProgress; // highest verse read or new progress object for accuracy
    };
}

export interface DailyStat {
    versesRead: number;
    chaptersCompleted: number;
}

export interface BibleReaderStats {
    progress: {
        [versionId: string]: ReadingProgress
    };
    activity: {
        [versionId: string]: string[] // Array of YYYY-MM-DD date strings
    };
    daily: {
        [date: string]: { // YYYY-MM-DD
            [versionId: string]: DailyStat
        }
    };
    // Gamification Stats
    xp: number;
    level: number;
    currentStreak: number;
    longestStreak: number;
    lastReadDate: string | null; // YYYY-MM-DD
    badges: string[]; // IDs of unlocked badges
}

export interface ThemeColors {
    '--bg-color': string;
    '--bg-gradient'?: string;
    '--bg-texture'?: string;
    '--surface-color': string;
    '--text-color': string;
    '--text-color-muted': string;
    '--accent-color': string;
    '--accent-color-rgb': string;
    '--border-color': string;
    '--accent-text-color'?: string;
    '--highlight-color'?: string;
    '--highlight-bg-color'?: string;
}

export interface Theme {
  id: string;
  name: string;
  base: 'light' | 'dark';
  colors: ThemeColors;
}

export interface Font {
  name: string;
  family: string;
  googleFont: string;
}

export interface FavoriteVerse {
    versionId: string;
    book: string;
    chapter: number;
    verse: number;
    text: string;
}

export interface Bookmark {
    versionId: string;
    book: string;
    chapter: number;
    verse?: number; // Optional for chapter-level bookmarks
    createdAt: number;
}

export interface ReadingGoal {
  type: 'daily' | 'weekly';
  unit: 'verses' | 'chapters';
  target: number;
}

export interface VerseReference {
    versionId: string;
    book: string;
    chapter: number;
    verse: number;
}

export interface JournalEntry {
    id: string; // Unique ID, e.g., timestamp
    title: string;
    content: string; // Markdown content
    references: VerseReference[];
    createdAt: number;
    updatedAt: number;
}

export interface Highlight {
    versionId: string;
    book: string;
    chapter: number;
    verse: number;
    color: string; // e.g., a hex code like '#ffcc00'
    text: string;
    createdAt: number;
}

export interface VerseOfTheDay {
  text: string;
  reference: string;
  book: string;
  chapter: number;
  verse: number;
}

export interface UserDataExport {
  favorites: FavoriteVerse[];
  stats: BibleReaderStats;
  bookmarks: Bookmark[];
  readingGoal?: ReadingGoal;
  journalEntries: JournalEntry[];
  highlights: Highlight[];
  notes?: VerseNote[];
  prayers?: PrayerItem[];
  memoryCards?: MemoryCard[];
}

export interface ReaderPreset {
  id: string;
  name: string;
  rate: number;
  pitch: number;
  verseDelay: number; // ms between verses
  punctuationScale: number; // multiplier for punctuation pauses
}

export interface VerseNote {
  id: string;
  book: string;
  chapter: number;
  verse: number;
  versionId: string;
  verseText: string;
  note: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface PrayerItem {
  id: string;
  title: string;
  details: string;
  createdAt: number;
  answeredAt?: number;
  answerNote?: string;
}

/** Leitner-box spaced-repetition card for verse memorisation. */
export interface MemoryCard {
  id: string;
  book: string;
  chapter: number;
  verse: number;
  versionId: string;
  text: string;
  box: number;      // 0..5
  due: number;      // epoch ms
  streak: number;
  createdAt: number;
}

export interface ReaderSettings {
  presetId: string;
  rate: number;
  pitch: number;
  verseDelay: number;
  punctuationScale: number;
  engine?: 'system' | 'neural';
  neuralVoice?: string;
  christVoice?: string; // '' = same voice as narrator
  autoAdvance?: boolean; // keep reading into the next chapter
}

export interface ChapterInsight {
  readingTimeMinutes: number;
  keywords: string[];
  sentiment: 'Joyful' | 'Somber' | 'Neutral' | 'Instructional';
  wordCount: number;
}

// Gamification Types
export interface LevelInfo {
    level: number;
    title: string;
    xpThreshold: number;
}

export interface Badge {
    id: string;
    name: string;
    description: string;
    icon: string;
    condition: (stats: BibleReaderStats) => boolean;
}

export interface NotificationSettings {
    dailyReminder: boolean;
    dailyReminderTime: string; // HH:MM
    prayerReminders: string[]; // Array of HH:MM times
}
