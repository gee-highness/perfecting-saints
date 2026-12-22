import { UserDataExport } from '../types';

const USER_DATA_KEY = 'bible-reader-user-data';

const getDefaultUserData = (): UserDataExport => ({
  favorites: [],
  stats: {
    progress: {},
    activity: {},
    daily: {},
    xp: 0,
    level: 1,
    currentStreak: 0,
    longestStreak: 0,
    lastReadDate: null,
    badges: [],
  },
  bookmarks: [],
  readingGoal: undefined,
  journalEntries: [],
  highlights: [],
  notes: [],
  prayers: [],
  memoryCards: [],
});

export const getUserData = (): UserDataExport => {
  try {
    const rawData = localStorage.getItem(USER_DATA_KEY);
    if (rawData) {
      const parsedData = JSON.parse(rawData);
      // Merge parsed data with defaults to ensure all keys exist
      return { ...getDefaultUserData(), ...parsedData };
    }
  } catch (error) {
    console.error("Failed to parse user data from localStorage:", error);
  }
  return getDefaultUserData();
};

export const saveUserData = (data: UserDataExport): void => {
  try {
    const jsonString = JSON.stringify(data);
    localStorage.setItem(USER_DATA_KEY, jsonString);
  } catch (error) {
    console.error("Failed to save user data to localStorage:", error);
  }
};

export const exportUserData = (): void => {
  const data = getUserData();
  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = 'bible-reader-data.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const importUserData = (jsonString: string): void => {
  try {
    const data: UserDataExport = JSON.parse(jsonString);
    // Basic validation to ensure the file is somewhat correct
    if (data.favorites && data.stats && data.bookmarks && data.journalEntries) {
      saveUserData({ ...getDefaultUserData(), ...data });
    } else {
      throw new Error("Invalid data format for import. Missing required fields.");
    }
  } catch (error) {
    console.error("Failed to import user data:", error);
    throw error; // Re-throw to be caught by the caller
  }
};