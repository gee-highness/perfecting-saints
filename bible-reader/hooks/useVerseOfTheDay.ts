import { useState, useEffect } from 'react';
import { BibleBook, Book, VerseOfTheDay } from '../types';

const VOD_CACHE_KEY = 'bible-reader-vod';

// Simple pseudo-random number generator based on a seed
const seededRandom = (seed: number) => {
    const x = Math.sin(seed++) * 10000;
    return x - Math.floor(x);
};

export const useVerseOfTheDay = (
  books: BibleBook[],
  versionId: string,
  getBookContent: (bookName: string) => Promise<Book | null>
) => {
  const [verseOfTheDay, setVerseOfTheDay] = useState<VerseOfTheDay | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVerse = async () => {
      setLoading(true);

      const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD format
      
      try {
        const cachedData = localStorage.getItem(VOD_CACHE_KEY);
        if (cachedData) {
          const { date, verse, version } = JSON.parse(cachedData);
          if (date === today && version === versionId) {
            setVerseOfTheDay(verse);
            setLoading(false);
            return;
          }
        }
      } catch (e) {
        console.error("Failed to read VOD from cache", e);
      }

      if (!books || books.length === 0) {
        setLoading(false);
        return;
      }
      
      // Deterministic selection based on date
      const seed = today.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      
      const randomBookIndex = Math.floor(seededRandom(seed) * books.length);
      const randomBook = books[randomBookIndex];

      const chapterToFetch = Math.floor(seededRandom(seed + randomBookIndex) * randomBook.chapters) + 1;
      
      try {
        const bookContent = await getBookContent(randomBook.name);
        if (!bookContent) throw new Error("Could not fetch book content for VOD.");

        const chapterContent = bookContent.chapters.find(c => c.chapter === chapterToFetch);
        if (!chapterContent || chapterContent.verses.length === 0) throw new Error("Could not find chapter content for VOD.");

        const verseIndex = Math.floor(seededRandom(seed + chapterToFetch) * chapterContent.verses.length);
        const verseData = chapterContent.verses[verseIndex];

        const newVerse: VerseOfTheDay = {
          text: verseData.text,
          reference: `${randomBook.name} ${chapterToFetch}:${verseData.verse}`,
          book: randomBook.name,
          chapter: chapterToFetch,
          verse: verseData.verse,
        };

        setVerseOfTheDay(newVerse);
        localStorage.setItem(VOD_CACHE_KEY, JSON.stringify({ date: today, verse: newVerse, version: versionId }));

      } catch (error) {
        console.error("Failed to fetch Verse of the Day:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchVerse();
  }, [books, versionId, getBookContent]);

  return { verseOfTheDay, loading };
};