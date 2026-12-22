import { useState, useEffect, useCallback, useMemo } from 'react';
import { ReadingGoal, BibleReaderStats } from '../types';
import { getUserData, saveUserData } from '../utils/userData';

const getISODateString = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export const useReadingGoal = (stats: BibleReaderStats) => {
    const [readingGoal, setReadingGoalState] = useState<ReadingGoal | undefined>(() => getUserData().readingGoal);
    
    const setReadingGoal = useCallback((goal: ReadingGoal | undefined) => {
        setReadingGoalState(goal);
        const data = getUserData();
        saveUserData({ ...data, readingGoal: goal });
    }, []);
    
    const goalProgress = useMemo(() => {
        if (!readingGoal || !stats.daily) {
            return { current: 0, target: readingGoal?.target || 0, unit: readingGoal?.unit || 'verses', percentage: 0 };
        }
        
        const today = new Date();
        let current = 0;
        
        const loopDays = readingGoal.type === 'weekly' ? 7 : 1;

        for (let i = 0; i < loopDays; i++) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            const dateString = getISODateString(date);
            
            if (stats.daily[dateString]) {
                for (const versionId in stats.daily[dateString]) {
                    const dailyStat = stats.daily[dateString][versionId];
                    if (readingGoal.unit === 'verses') {
                        current += dailyStat.versesRead;
                    } else {
                        current += dailyStat.chaptersCompleted;
                    }
                }
            }
        }
        
        const percentage = readingGoal.target > 0 ? Math.min(100, Math.round((current / readingGoal.target) * 100)) : 0;
        
        return { current, target: readingGoal.target, unit: readingGoal.unit, percentage };
    }, [readingGoal, stats.daily]);
    
    return { readingGoal, setReadingGoal, goalProgress };
};