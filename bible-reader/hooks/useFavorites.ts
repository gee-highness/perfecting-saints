import { useState, useEffect, useCallback } from 'react';
import { FavoriteVerse } from '../types';
import { getUserData, saveUserData } from '../utils/userData';

export const useFavorites = () => {
  const [favorites, setFavorites] = useState<FavoriteVerse[]>([]);

  useEffect(() => {
    const data = getUserData();
    setFavorites(data.favorites);
  }, []);

  const updateFavorites = (newFavorites: FavoriteVerse[]) => {
      setFavorites(newFavorites);
      const currentData = getUserData();
      saveUserData({ ...currentData, favorites: newFavorites });
  };

  const addFavorite = useCallback((verse: FavoriteVerse) => {
    setFavorites(prev => {
        const updated = [...prev, verse];
        updateFavorites(updated);
        return updated;
    });
  }, []);

  const removeFavorite = useCallback((verseToRemove: FavoriteVerse) => {
    setFavorites(prev => {
        const newFavorites = prev.filter(
          fav => !(fav.versionId === verseToRemove.versionId && fav.book === verseToRemove.book && fav.chapter === verseToRemove.chapter && fav.verse === verseToRemove.verse)
        );
        updateFavorites(newFavorites);
        return newFavorites;
    });
  }, []);

  const isFavorite = useCallback((verseToCheck: Omit<FavoriteVerse, 'text'>) => {
    return favorites.some(
      fav => fav.versionId === verseToCheck.versionId && fav.book === verseToCheck.book && fav.chapter === verseToCheck.chapter && fav.verse === verseToCheck.verse
    );
  }, [favorites]);
  
  const clearFavorites = useCallback(() => {
    updateFavorites([]);
  }, []);

  return { favorites, addFavorite, removeFavorite, isFavorite, clearFavorites };
};