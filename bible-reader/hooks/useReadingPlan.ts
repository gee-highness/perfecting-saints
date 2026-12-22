import { useState, useCallback, useMemo, useEffect } from 'react';
import { PLANS, PlanChapter, chapterKey, dayNumber } from '../utils/plans';

interface PlanState { planId: string; startDate: string; done: string[]; }
const KEY = 'bible-reader-plan';

export const useReadingPlan = () => {
  const [state, setState] = useState<PlanState | null>(() => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } });
  useEffect(() => { try { state ? localStorage.setItem(KEY, JSON.stringify(state)) : localStorage.removeItem(KEY); } catch { /* ignore */ } }, [state]);

  const plan = useMemo(() => PLANS.find(p => p.id === state?.planId) || null, [state?.planId]);
  const days = useMemo(() => (plan ? plan.build() : []), [plan]);
  const doneSet = useMemo(() => new Set(state?.done || []), [state?.done]);

  const isDayDone = useCallback((i: number) => (days[i] || []).every(c => doneSet.has(chapterKey(c))), [days, doneSet]);
  const today = state && plan ? Math.min(Math.max(dayNumber(state.startDate), 1), plan.days) : 0;
  const completedDays = useMemo(() => days.filter((_, i) => isDayDone(i)).length, [days, isDayDone]);
  const behind = useMemo(() => { let n = 0; for (let i = 0; i < today - 1; i++) if (!isDayDone(i)) n++; return n; }, [today, isDayDone]);
  const streak = useMemo(() => { let s = 0; for (let i = today - 1; i >= 0; i--) { if (isDayDone(i)) s++; else if (i !== today - 1) break; } return s; }, [today, isDayDone]);

  const start = useCallback((planId: string) => setState({ planId, startDate: new Date().toISOString(), done: [] }), []);
  const stop = useCallback(() => setState(null), []);
  const setChapterDone = useCallback((c: PlanChapter, done: boolean) => setState(s => {
    if (!s) return s;
    const k = chapterKey(c); const has = s.done.includes(k);
    return done === has ? s : { ...s, done: done ? [...s.done, k] : s.done.filter(x => x !== k) };
  }), []);
  /** Called when the reader finishes a chapter anywhere in the app. */
  const markChapterRead = useCallback((book: string, chapter: number) => setChapterDone({ book, chapter }, true), [setChapterDone]);
  const isChapterDone = useCallback((c: PlanChapter) => doneSet.has(chapterKey(c)), [doneSet]);

  return { plan, days, today, completedDays, behind, streak, start, stop, setChapterDone, markChapterRead, isChapterDone, isDayDone, active: !!plan };
};
