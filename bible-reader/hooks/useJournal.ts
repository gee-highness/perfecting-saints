import { useState, useEffect, useCallback } from 'react';
import { JournalEntry } from '../types';
import { getUserData, saveUserData } from '../utils/userData';

export const useJournal = () => {
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);

  useEffect(() => {
    const data = getUserData();
    const sorted = (data.journalEntries || []).sort((a, b) => b.createdAt - a.createdAt);
    setJournalEntries(sorted);
  }, []);

  const updateJournalEntries = (entries: JournalEntry[]) => {
    const sortedEntries = entries.sort((a, b) => b.createdAt - a.createdAt);
    setJournalEntries(sortedEntries);
    const currentData = getUserData();
    saveUserData({ ...currentData, journalEntries: sortedEntries });
  };

  const addJournalEntry = useCallback((entry: Omit<JournalEntry, 'id'>) => {
    setJournalEntries(prev => {
        const now = Date.now();
        const newEntry: JournalEntry = {
          ...entry,
          id: String(now),
          createdAt: now,
          updatedAt: now,
        };
        const updated = [...prev, newEntry];
        updateJournalEntries(updated);
        return updated.sort((a, b) => b.createdAt - a.createdAt);
    });
  }, []);

  const updateJournalEntry = useCallback((updatedEntry: JournalEntry) => {
    setJournalEntries(prev => {
        const updatedEntries = prev.map(entry =>
          entry.id === updatedEntry.id ? { ...updatedEntry, updatedAt: Date.now() } : entry
        );
        updateJournalEntries(updatedEntries);
        return updatedEntries;
    });
  }, []);

  const removeJournalEntry = useCallback((entryId: string) => {
    setJournalEntries(prev => {
        const updatedEntries = prev.filter(entry => entry.id !== entryId);
        updateJournalEntries(updatedEntries);
        return updatedEntries;
    });
  }, []);

  const clearJournal = useCallback(() => {
    updateJournalEntries([]);
  }, []);

  return { journalEntries, addJournalEntry, updateJournalEntry, removeJournalEntry, clearJournal };
};