import { useState, useCallback, useEffect } from 'react';
import { VerseNote, PrayerItem, MemoryCard } from '../types';
import { getUserData, saveUserData } from '../utils/userData';
import { reviewCard } from '../utils/srs';

const uid = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`;

/** Verse notes (with tags), prayer list and memorisation cards. Stored with the rest of the user data, so
 *  they travel with backups/exports. */
export const useStudy = () => {
  const [notes, setNotes] = useState<VerseNote[]>([]);
  const [prayers, setPrayers] = useState<PrayerItem[]>([]);
  const [cards, setCards] = useState<MemoryCard[]>([]);

  useEffect(() => {
    const d = getUserData();
    setNotes(d.notes || []); setPrayers(d.prayers || []); setCards(d.memoryCards || []);
  }, []);

  const persist = useCallback((patch: { notes?: VerseNote[]; prayers?: PrayerItem[]; memoryCards?: MemoryCard[] }) => {
    saveUserData({ ...getUserData(), ...patch });
  }, []);

  const saveNote = useCallback((n: Omit<VerseNote, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
    setNotes(prev => {
      const now = Date.now();
      const next = n.id && prev.some(x => x.id === n.id)
        ? prev.map(x => x.id === n.id ? { ...x, ...n, updatedAt: now } as VerseNote : x)
        : [{ ...n, id: uid(), createdAt: now, updatedAt: now } as VerseNote, ...prev];
      persist({ notes: next }); return next;
    });
  }, [persist]);
  const deleteNote = useCallback((id: string) => setNotes(prev => { const next = prev.filter(n => n.id !== id); persist({ notes: next }); return next; }), [persist]);

  const addPrayer = useCallback((title: string, details = '') => setPrayers(prev => {
    const next = [{ id: uid(), title, details, createdAt: Date.now() }, ...prev]; persist({ prayers: next }); return next;
  }), [persist]);
  const updatePrayer = useCallback((id: string, patch: Partial<PrayerItem>) => setPrayers(prev => {
    const next = prev.map(p => p.id === id ? { ...p, ...patch } : p); persist({ prayers: next }); return next;
  }), [persist]);
  const deletePrayer = useCallback((id: string) => setPrayers(prev => { const next = prev.filter(p => p.id !== id); persist({ prayers: next }); return next; }), [persist]);

  const addCard = useCallback((c: Pick<MemoryCard, 'book' | 'chapter' | 'verse' | 'versionId' | 'text'>) => {
    let added = false;
    setCards(prev => {
      if (prev.some(x => x.book === c.book && x.chapter === c.chapter && x.verse === c.verse)) return prev;
      added = true;
      const next = [...prev, { ...c, id: uid(), box: 0, due: Date.now(), streak: 0, createdAt: Date.now() }];
      persist({ memoryCards: next }); return next;
    });
    return added;
  }, [persist]);
  const review = useCallback((id: string, correct: boolean) => setCards(prev => {
    const next = prev.map(c => c.id === id ? reviewCard(c, correct) : c); persist({ memoryCards: next }); return next;
  }), [persist]);
  const deleteCard = useCallback((id: string) => setCards(prev => { const next = prev.filter(c => c.id !== id); persist({ memoryCards: next }); return next; }), [persist]);

  /** Re-read from storage (after an import/restore). */
  const reload = useCallback(() => { const d = getUserData(); setNotes(d.notes || []); setPrayers(d.prayers || []); setCards(d.memoryCards || []); }, []);

  return { notes, saveNote, deleteNote, prayers, addPrayer, updatePrayer, deletePrayer, cards, addCard, review, deleteCard, reload };
};

export const notesToMarkdown = (notes: VerseNote[]): string =>
  '# My Bible notes\n\n' + notes.map(n =>
    `## ${n.book} ${n.chapter}:${n.verse}${n.tags.length ? '  ' + n.tags.map(t => `#${t}`).join(' ') : ''}\n> ${n.verseText}\n\n${n.note}\n`
  ).join('\n');
