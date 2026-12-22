
import { BibleReaderStats, LevelInfo, Badge } from '../types';

export const LEVELS: LevelInfo[] = [
    { level: 1, title: "Seeker", xpThreshold: 0 },
    { level: 2, title: "Believer", xpThreshold: 200 }, // ~2 chapters
    { level: 3, title: "Disciple", xpThreshold: 1000 }, // ~10 chapters
    { level: 4, title: "Student", xpThreshold: 2500 },
    { level: 5, title: "Scholar", xpThreshold: 5000 },
    { level: 6, title: "Sage", xpThreshold: 10000 },
    { level: 7, title: "Prophet", xpThreshold: 25000 },
    { level: 8, title: "Saint", xpThreshold: 50000 },
    { level: 9, title: "Legend", xpThreshold: 100000 },
    { level: 10, title: "Patriarch", xpThreshold: 250000 },
];

export const BADGES: Badge[] = [
    {
        id: 'first_step',
        name: 'First Step',
        description: 'Read your first verse',
        icon: '🦶',
        condition: (stats) => Object.keys(stats.progress).length > 0
    },
    {
        id: 'streak_3',
        name: 'Consistency',
        description: 'Reach a 3-day streak',
        icon: '🔥',
        condition: (stats) => stats.currentStreak >= 3
    },
    {
        id: 'streak_7',
        name: 'Faithful',
        description: 'Reach a 7-day streak',
        icon: '🕯️',
        condition: (stats) => stats.currentStreak >= 7
    },
    {
        id: 'streak_30',
        name: 'Devoted',
        description: 'Reach a 30-day streak',
        icon: '👑',
        condition: (stats) => stats.currentStreak >= 30
    },
    {
        id: 'early_riser',
        name: 'Early Riser',
        description: 'Read between 4AM and 8AM',
        icon: '🌅',
        condition: (_) => {
            const h = new Date().getHours();
            return h >= 4 && h <= 8;
        }
    },
    {
        id: 'night_owl',
        name: 'Night Owl',
        description: 'Read between 10PM and 2AM',
        icon: '🦉',
        condition: (_) => {
            const h = new Date().getHours();
            return h >= 22 || h <= 2;
        }
    },
    {
        id: 'chapter_master',
        name: 'Chapter Master',
        description: 'Complete 10 Chapters',
        icon: '📜',
        condition: (stats) => {
             let count = 0;
             Object.values(stats.progress).forEach(bookMap => {
                 Object.values(bookMap).forEach(book => {
                     Object.values(book).forEach(chap => {
                         if((chap as any).completed) count++;
                     })
                 })
             });
             return count >= 10;
        }
    },
    {
        id: 'book_worm',
        name: 'Book Worm',
        description: 'Complete 50 Chapters',
        icon: '📚',
        condition: (stats) => {
             let count = 0;
             Object.values(stats.progress).forEach(bookMap => {
                 Object.values(bookMap).forEach(book => {
                     Object.values(book).forEach(chap => {
                         if((chap as any).completed) count++;
                     })
                 })
             });
             return count >= 50;
        }
    },
    {
        id: 'xp_1000',
        name: 'On the Path',
        description: 'Earn 1000 XP',
        icon: '⭐',
        condition: (stats) => stats.xp >= 1000
    },
    {
        id: 'level_5',
        name: 'Scholar',
        description: 'Reach Level 5',
        icon: '🎓',
        condition: (stats) => stats.level >= 5
    }
];

export const getLevelInfo = (xp: number): { current: LevelInfo, next: LevelInfo | null, progress: number } => {
    let current = LEVELS[0];
    let next = LEVELS[1];

    for (let i = 0; i < LEVELS.length; i++) {
        if (xp >= LEVELS[i].xpThreshold) {
            current = LEVELS[i];
            next = LEVELS[i + 1] || null;
        } else {
            break;
        }
    }

    let progress = 0;
    if (next) {
        const range = next.xpThreshold - current.xpThreshold;
        const gained = xp - current.xpThreshold;
        progress = Math.min(100, Math.max(0, (gained / range) * 100));
    } else {
        progress = 100; // Max level
    }

    return { current, next, progress };
};

export const checkForNewBadges = (stats: BibleReaderStats): Badge[] => {
    const newBadges: Badge[] = [];
    BADGES.forEach(badge => {
        if (!stats.badges.includes(badge.id)) {
            if (badge.condition(stats)) {
                newBadges.push(badge);
            }
        }
    });
    return newBadges;
};
