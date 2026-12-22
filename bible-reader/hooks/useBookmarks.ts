import { useState, useEffect, useCallback } from 'react';
import { Bookmark } from '../types';
import { getUserData, saveUserData } from '../utils/userData';

export const useBookmarks = () => {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);

  useEffect(() => {
    const data = getUserData();
    const sorted = (data.bookmarks || []).sort((a, b) => b.createdAt - a.createdAt);
    setBookmarks(sorted);
  }, []);

  const updateBookmarks = (newBookmarks: Bookmark[]) => {
      const sortedBookmarks = newBookmarks.sort((a, b) => b.createdAt - a.createdAt);
      setBookmarks(sortedBookmarks);
      const currentData = getUserData();
      saveUserData({ ...currentData, bookmarks: sortedBookmarks });
  };

  const addBookmark = useCallback((bookmark: Omit<Bookmark, 'createdAt'>) => {
    setBookmarks(prevBookmarks => {
        const newBookmark: Bookmark = { ...bookmark, createdAt: Date.now() };
        const exists = prevBookmarks.some(b => 
            b.versionId === newBookmark.versionId &&
            b.book === newBookmark.book &&
            b.chapter === newBookmark.chapter &&
            b.verse === newBookmark.verse
        );
        if (exists) {
            return prevBookmarks;
        }
        const updated = [...prevBookmarks, newBookmark];
        updateBookmarks(updated);
        return updated.sort((a, b) => b.createdAt - a.createdAt);
    });
  }, []);

  const removeBookmark = useCallback((bookmarkToRemove: Omit<Bookmark, 'createdAt'>) => {
    setBookmarks(prevBookmarks => {
        const newBookmarks = prevBookmarks.filter(
          b => !(
            b.versionId === bookmarkToRemove.versionId &&
            b.book === bookmarkToRemove.book &&
            b.chapter === bookmarkToRemove.chapter &&
            b.verse === bookmarkToRemove.verse
          )
        );
        updateBookmarks(newBookmarks);
        return newBookmarks;
    });
  }, []);

  const isBookmarked = useCallback((bookmarkToCheck: Omit<Bookmark, 'createdAt'>) => {
    return bookmarks.some(
      b => 
        b.versionId === bookmarkToCheck.versionId &&
        b.book === bookmarkToCheck.book &&
        b.chapter === bookmarkToCheck.chapter &&
        b.verse === bookmarkToCheck.verse
    );
  }, [bookmarks]);
  
  const clearBookmarks = useCallback(() => {
    updateBookmarks([]);
  }, []);

  return { bookmarks, addBookmark, removeBookmark, isBookmarked, clearBookmarks };
};