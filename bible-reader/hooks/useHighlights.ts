import { useState, useEffect, useCallback } from 'react';
import { Highlight } from '../types';
import { getUserData, saveUserData } from '../utils/userData';

type VerseRef = Omit<Highlight, 'color' | 'createdAt' | 'text'>;

export const useHighlights = () => {
  const [highlights, setHighlights] = useState<Highlight[]>([]);

  useEffect(() => {
    const data = getUserData();
    setHighlights(data.highlights || []);
  }, []);

  const updateHighlights = (newHighlights: Highlight[]) => {
    setHighlights(newHighlights);
    const currentData = getUserData();
    saveUserData({ ...currentData, highlights: newHighlights });
  };

  const addHighlight = useCallback((highlight: Omit<Highlight, 'createdAt'>) => {
    setHighlights(prev => {
      const existingIndex = prev.findIndex(h =>
        h.versionId === highlight.versionId &&
        h.book === highlight.book &&
        h.chapter === highlight.chapter &&
        h.verse === highlight.verse
      );
      
      const newHighlight: Highlight = { ...highlight, createdAt: Date.now() };

      let updated: Highlight[];
      if (existingIndex > -1) {
        // Update existing highlight
        updated = [...prev];
        updated[existingIndex] = newHighlight;
      } else {
        // Add new highlight
        updated = [...prev, newHighlight];
      }
      
      updateHighlights(updated);
      return updated;
    });
  }, []);

  const removeHighlight = useCallback((verseRef: VerseRef) => {
    setHighlights(prev => {
      const newHighlights = prev.filter(h =>
        !(h.versionId === verseRef.versionId &&
          h.book === verseRef.book &&
          h.chapter === verseRef.chapter &&
          h.verse === verseRef.verse)
      );
      updateHighlights(newHighlights);
      return newHighlights;
    });
  }, []);

  const getHighlightColor = useCallback((verseRef: VerseRef): string | null => {
    const highlight = highlights.find(h =>
      h.versionId === verseRef.versionId &&
      h.book === verseRef.book &&
      h.chapter === verseRef.chapter &&
      h.verse === verseRef.verse
    );
    return highlight ? highlight.color : null;
  }, [highlights]);

  return { highlights, addHighlight, removeHighlight, getHighlightColor };
};
