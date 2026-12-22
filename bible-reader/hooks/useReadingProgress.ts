
import { useState, useEffect, useCallback } from 'react';
import { BibleReaderStats, ChapterProgress } from '../types';
import { getUserData, saveUserData } from '../utils/userData';
import { getLevelInfo, checkForNewBadges } from '../utils/gamification';

const getTodayDateString = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// XP Constants
const XP_PER_VERSE = 5;
const XP_PER_CHAPTER = 50;

export const useReadingProgress = () => {
  const [stats, setStats] = useState<BibleReaderStats>({ 
      progress: {}, 
      activity: {}, 
      daily: {},
      xp: 0,
      level: 1,
      currentStreak: 0,
      longestStreak: 0,
      lastReadDate: null,
      badges: []
  });

  // Load and initialize stats
  useEffect(() => {
    const data = getUserData();
    const loadedStats = (data.stats || {}) as Partial<BibleReaderStats>;
    
    // Backfill gamification fields if missing
    const mergedStats: BibleReaderStats = {
        progress: loadedStats.progress || {},
        activity: loadedStats.activity || {},
        daily: loadedStats.daily || {},
        xp: loadedStats.xp || 0,
        level: loadedStats.level || 1,
        currentStreak: loadedStats.currentStreak || 0,
        longestStreak: loadedStats.longestStreak || 0,
        lastReadDate: loadedStats.lastReadDate || null,
        badges: loadedStats.badges || []
    };
    
    setStats(mergedStats);
  }, []);
  
  const updateStats = (newStats: BibleReaderStats): { leveledUp: boolean, newBadges: string[] } => {
      // Calculate Level based on new XP
      const { current } = getLevelInfo(newStats.xp);
      const leveledUp = current.level > newStats.level;
      newStats.level = current.level;

      // Check badges
      const badgesUnlocked = checkForNewBadges(newStats);
      const newBadgeIds = badgesUnlocked.map(b => b.id);
      newStats.badges = [...newStats.badges, ...newBadgeIds];

      setStats(newStats);
      const currentData = getUserData();
      saveUserData({ ...currentData, stats: newStats });

      return { leveledUp, newBadges: newBadgeIds };
  }

  const updateStreak = (currentStats: BibleReaderStats) => {
      const today = getTodayDateString();
      
      if (currentStats.lastReadDate === today) {
          return; // Already updated streak today
      }

      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth()+1).padStart(2,'0')}-${String(yesterday.getDate()).padStart(2,'0')}`;

      if (currentStats.lastReadDate === yesterdayStr) {
          // Continuous streak
          currentStats.currentStreak += 1;
      } else {
          // Broken streak or new user
          currentStats.currentStreak = 1;
      }

      if (currentStats.currentStreak > currentStats.longestStreak) {
          currentStats.longestStreak = currentStats.currentStreak;
      }
      
      currentStats.lastReadDate = today;
  };

  const markVerseAsRead = useCallback((versionId: string, bookName: string, chapter: number, verse: number, chapterVerseCount: number) => {
    let eventResult = { leveledUp: false, newBadges: [] as string[] };

    setStats(prevStats => {
        const newStats: BibleReaderStats = JSON.parse(JSON.stringify(prevStats));

        // Initialize structures
        if (!newStats.progress[versionId]) newStats.progress[versionId] = {};
        if (!newStats.progress[versionId][bookName]) newStats.progress[versionId][bookName] = {};
        if (!newStats.activity[versionId]) newStats.activity[versionId] = [];
        if (!newStats.daily) newStats.daily = {};

        const today = getTodayDateString();
        if (!newStats.daily[today]) newStats.daily[today] = {};
        if (!newStats.daily[today][versionId]) newStats.daily[today][versionId] = { versesRead: 0, chaptersCompleted: 0 };
    
        let hasChanged = false;
        const chapterProgressData = newStats.progress[versionId][bookName][chapter];
        let currentHighest: number;
        let wasCompleted: boolean;

        if (typeof chapterProgressData === 'number') {
            currentHighest = chapterProgressData;
            wasCompleted = currentHighest >= chapterVerseCount;
        } else if (typeof chapterProgressData === 'object' && chapterProgressData !== null) {
            currentHighest = chapterProgressData.highest;
            wasCompleted = chapterProgressData.completed;
        } else { 
            currentHighest = 0;
            wasCompleted = false;
        }

        if (verse > currentHighest) {
          const newlyReadCount = verse - currentHighest;
          const isNowCompleted = verse >= chapterVerseCount;
          
          newStats.progress[versionId][bookName][chapter] = {
              highest: verse,
              completed: isNowCompleted,
          };
          
          // Stats
          newStats.daily[today][versionId].versesRead += newlyReadCount;
          
          // XP Gain
          newStats.xp += (newlyReadCount * XP_PER_VERSE);

          if (isNowCompleted && !wasCompleted) {
            newStats.daily[today][versionId].chaptersCompleted += 1;
            newStats.xp += XP_PER_CHAPTER; // Bonus for finishing chapter
          }
          
          hasChanged = true;
        }
        
        if (!newStats.activity[versionId].includes(today)) {
            newStats.activity[versionId].push(today);
            hasChanged = true;
        }
        
        updateStreak(newStats);
    
        if (hasChanged) {
            eventResult = updateStats(newStats); // This saves internally
            return newStats;
        }

        return prevStats;
    });
    
    return eventResult;
  }, []);

  const markChapterAsRead = useCallback((versionId: string, bookName: string, chapter: number, chapterVerseCount: number) => {
    let eventResult = { leveledUp: false, newBadges: [] as string[] };

    setStats(prevStats => {
        const newStats: BibleReaderStats = JSON.parse(JSON.stringify(prevStats));

        if (!newStats.progress[versionId]) newStats.progress[versionId] = {};
        if (!newStats.progress[versionId][bookName]) newStats.progress[versionId][bookName] = {};
        if (!newStats.activity[versionId]) newStats.activity[versionId] = [];
        if (!newStats.daily) newStats.daily = {};

        const today = getTodayDateString();
        if (!newStats.daily[today]) newStats.daily[today] = {};
        if (!newStats.daily[today][versionId]) newStats.daily[today][versionId] = { versesRead: 0, chaptersCompleted: 0 };
    
        const chapterProgressData = newStats.progress[versionId][bookName][chapter];
        
        let currentHighest = 0;
        let wasCompleted = false;

        if (typeof chapterProgressData === 'object' && chapterProgressData !== null) {
            currentHighest = chapterProgressData.highest;
            wasCompleted = chapterProgressData.completed;
        } else if (typeof chapterProgressData === 'number') {
             currentHighest = chapterProgressData;
        }

        if (wasCompleted) return prevStats;

        const newlyReadCount = chapterVerseCount - currentHighest;
        
        newStats.progress[versionId][bookName][chapter] = {
            highest: chapterVerseCount,
            completed: true,
        };
        
        if (newlyReadCount > 0) {
          newStats.daily[today][versionId].versesRead += newlyReadCount;
          newStats.xp += (newlyReadCount * XP_PER_VERSE);
        }
        newStats.daily[today][versionId].chaptersCompleted += 1;
        newStats.xp += XP_PER_CHAPTER;
        
        if (!newStats.activity[versionId].includes(today)) {
            newStats.activity[versionId].push(today);
        }
        
        updateStreak(newStats);
    
        eventResult = updateStats(newStats);
        return newStats;
    });
    
    return eventResult;
  }, []);

  const getChapterProgress = useCallback((versionId: string, bookName: string, chapterCount: number) => {
    if (!chapterCount) return 0;
    const versionProgress = stats.progress[versionId];
    if (!versionProgress) return 0;
    
    const bookProgress = versionProgress[bookName];
    if (!bookProgress) return 0;
    
    const completedChapters = Object.values(bookProgress).filter(progress => {
        return typeof progress === 'object' && progress !== null && (progress as ChapterProgress).completed;
    }).length;

    return Math.round((completedChapters / chapterCount) * 100);
  }, [stats.progress]);
  
  const clearStats = useCallback(() => {
      const emptyStats: BibleReaderStats = { 
          progress: {}, 
          activity: {}, 
          daily: {}, 
          xp: 0, 
          level: 1, 
          currentStreak: 0, 
          longestStreak: 0, 
          lastReadDate: null, 
          badges: [] 
      };
      setStats(emptyStats);
      const data = getUserData();
      saveUserData({ ...data, stats: emptyStats });
  }, []);

  return { stats, markVerseAsRead, markChapterAsRead, getChapterProgress, clearStats };
};