
import { BASE } from '../utils/base';import { useState, useEffect, useCallback, useRef } from 'react';
import { BibleVersion, BibleBook, Book, LogEntry } from '../types';
import * as db from '../utils/db';
import { StoredVersionInfo } from '../utils/db';

export interface StorageStatus {
  isProcessing: boolean;
  progress: number;
  message: string;
  logs: LogEntry[];
  processingVersionId?: string;
  versions: {
    [versionId: string]: {
      processed: boolean;
    };
  };
}

const formatBytes = (bytes: number, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

export const useBibleStorage = (selectedVersionId: string, currentBookName?: string | null) => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [availableVersions, setAvailableVersions] = useState<BibleVersion[]>([]);
  const [books, setBooks] = useState<BibleBook[]>([]);
  const [currentBookContent, setCurrentBookContent] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [storageStatus, setStorageStatus] = useState<StorageStatus>({
    isProcessing: false,
    progress: 0,
    message: 'Initializing...',
    logs: [{ timestamp: new Date().toLocaleTimeString(), message: 'Application starting...' }],
    versions: {}
  });
  const workerRef = useRef<Worker | null>(null);

  console.log('[BibleData] Hook rendered or state updated.');

  useEffect(() => {
    // Cleanup worker on component unmount
    return () => {
      if (workerRef.current) {
        console.log('[BibleData] Terminating active worker on unmount.');
        workerRef.current.terminate();
      }
    }
  }, []);

  const updateStatus = useCallback((
    update: Partial<Omit<StorageStatus, 'logs' | 'versions'>> | ((prev: StorageStatus) => Partial<Omit<StorageStatus, 'logs' | 'versions'>>)
  ) => {
    setStorageStatus(prev => {
      const newPartialState = typeof update === 'function' ? update(prev) : update;

      const newLogs = newPartialState.message && newPartialState.message !== prev.message ?
        [...prev.logs, { timestamp: new Date().toLocaleTimeString(), message: newPartialState.message }] :
        prev.logs;

      if (newLogs.length > 100) {
        newLogs.splice(0, newLogs.length - 100);
      }

      // Also update the static HTML loader if it's still present
      const messageEl = document.getElementById('loader-message');
      const progressBar = document.getElementById('loader-progress-bar');
      const logContainer = document.getElementById('initial-logs');

      if (messageEl && newPartialState.message) messageEl.textContent = newPartialState.message;
      if (progressBar && newPartialState.progress !== undefined) (progressBar as HTMLElement).style.width = `${newPartialState.progress}%`;
      if (logContainer && newLogs.length > prev.logs.length) {
        const newLog = newLogs[newLogs.length - 1];
        const logEntry = document.createElement('div');
        logEntry.innerHTML = `<span class="opacity-50 select-none">${newLog.timestamp} </span><span>${newLog.message}</span>`;
        logContainer.prepend(logEntry);
      }

      return { ...prev, ...newPartialState, logs: newLogs };
    });
  }, []);

  const updateStorageVersions = useCallback(async () => {
    console.log('[BibleData] Updating storage versions status from DB.');
    try {
      const storedVersions = await db.getAllStoredVersionsInfo();
      const versionsStatus: StorageStatus['versions'] = {};

      storedVersions.forEach(v => {
        versionsStatus[v.id] = { processed: v.processed };
      });

      console.log('[BibleData] Storage versions status updated:', versionsStatus);

      // Use functional update to ensure we get the latest state
      setStorageStatus(prev => ({
        ...prev,
        versions: versionsStatus
      }));

      return storedVersions;
    } catch (error) {
      console.error('[BibleData] Error updating storage versions:', error);
      return [];
    }
  }, []);

  const downloadVersion = useCallback(async (versionId: string) => {
    console.log(`[BibleData] downloadVersion called for: ${versionId}`);
    if (workerRef.current) {
      console.warn(`[BibleData] Terminating existing worker before starting new download.`);
      workerRef.current.terminate();
    }

    const versionMeta = availableVersions.find(v => v.id === versionId);
    if (!versionMeta) {
      console.error(`[BibleData] Cannot download version "${versionId}". Not found in available versions.`);
      return;
    }

    updateStatus({
      isProcessing: true,
      progress: 0,
      message: `Initializing download process...`,
      processingVersionId: versionId,
    });

    const worker = new Worker(BASE + 'workers/json.worker.js');
    workerRef.current = worker;
    console.log(`[BibleData] Worker created for ${versionId}.`);

    worker.onmessage = async (event) => {
      const { type, payload } = event.data;
      // console.log(`[BibleData] Received message from worker: ${type}`, payload);

      if (type === 'progress') {
        updateStatus(payload);
      } else if (type === 'error') {
        const errorMsg = `Failed to download version ${versionId}: ${payload}`;
        console.error(`[BibleData] Worker error:`, errorMsg);
        setError(errorMsg);
        updateStatus({ message: errorMsg, isProcessing: false, processingVersionId: undefined });
        worker.terminate();
        workerRef.current = null;
      } else if (type === 'complete') {
        console.log(`[BibleData] Worker completed download for ${versionId}. Starting DB storage.`);
        const { versionData } = payload;

        try {
          updateStatus({ message: `Storing Bible data...` });
          const bookNames = Object.keys(versionData);
          const totalBooks = bookNames.length;
          const bookList: BibleBook[] = [];

          await db.deleteBooksForVersion(versionId, bookNames.map(name => ({ name, chapters: 0 })));

          for (let i = 0; i < totalBooks; i++) {
            const bookName = bookNames[i];
            const chaptersData = versionData[bookName];
            const chapterList = Object.keys(chaptersData).map(c => ({
              chapter: parseInt(c, 10),
              verses: Object.entries(chaptersData[c]).map(([v, t]) => ({ verse: parseInt(v, 10), text: t as string }))
            }));

            const bookToStore: Book = { name: bookName, chapters: chapterList };
            await db.storeBook(versionId, bookToStore);
            bookList.push({ name: bookName, chapters: chapterList.length });

            const processingProgress = 50 + Math.round(((i + 1) / totalBooks) * 48);
            updateStatus({ progress: processingProgress, message: `Storing ${bookName} (${i + 1}/${totalBooks})...` });
          }

          updateStatus({ progress: 98, message: `Finalizing installation...` });
          const versionInfo: StoredVersionInfo = { id: versionId, name: versionMeta.name, processed: true, bookList };
          await db.storeVersionInfo(versionInfo);
          console.log(`[BibleData] Version info for ${versionId} stored successfully.`);

          // CRITICAL: Force update the storage versions status
          await updateStorageVersions();

          updateStatus({
            progress: 100,
            message: `${versionMeta.name} installed successfully!`,
            isProcessing: false,
            processingVersionId: undefined,
          });

        } catch (e: any) {
          const errorMsg = `Failed to store version ${versionId}: ${e.message}`;
          console.error(`[BibleData] DB storage error:`, e);
          setError(errorMsg);
          updateStatus({ message: errorMsg, isProcessing: false, processingVersionId: undefined });
        } finally {
          console.log(`[BibleData] Terminating worker after storage process for ${versionId}.`);
          worker.terminate();
          workerRef.current = null;
        }
      }
    };

    worker.onerror = (e) => {
      const errorMsg = `Worker script error for ${versionId}: ${e.message}`;
      console.error(`[BibleData] Worker onerror:`, e);
      setError(errorMsg);
      updateStatus({ message: errorMsg, isProcessing: false, processingVersionId: undefined });
      worker.terminate();
      workerRef.current = null;
    };

    worker.postMessage({ versionId, versionMeta });

  }, [availableVersions, updateStatus, updateStorageVersions]);

  const removeVersion = useCallback(async (versionId: string) => {
    console.log(`[BibleData] removeVersion called for: ${versionId}`);
    const versionMeta = availableVersions.find(v => v.id === versionId);
    if (!versionMeta) {
      console.error(`[BibleData] Cannot remove version "${versionId}". Not found.`);
      return;
    }

    updateStatus({
      isProcessing: true,
      progress: 0,
      message: `Preparing to remove ${versionMeta.name}...`,
      processingVersionId: versionId,
    });

    try {
      const versionInfo = await db.getStoredVersionInfo(versionId);
      if (versionInfo) {
        updateStatus({ progress: 10, message: `Deleting book data for ${versionInfo.name}...` });
        await db.deleteBooksForVersion(versionId, versionInfo.bookList);
        updateStatus({ progress: 50, message: `Book data deleted.` });
        await db.deleteVersionInfo(versionId);
        updateStatus({ progress: 90, message: `Version info deleted.` });
      } else {
        console.warn(`[BibleData] Version ${versionId} not found in DB for removal.`);
        updateStatus({ message: `Version ${versionId.toUpperCase()} not found in database.` });
      }

      updateStatus({
        progress: 100,
        message: `${versionMeta.name} removed successfully.`,
        isProcessing: false,
        processingVersionId: undefined,
      });

      if (versionMeta.source === 'ao') setAvailableVersions(prev => prev.filter(v => v.id !== versionId));
      await updateStorageVersions();

    } catch (e: any) {
      const errorMsg = `Failed to remove version ${versionId}: ${e.message}`;
      console.error(`[BibleData] Failed to remove version:`, e);
      updateStatus({ message: errorMsg, isProcessing: false, processingVersionId: undefined });
    }
  }, [availableVersions, updateStatus, updateStorageVersions]);

  useEffect(() => {
    const initialize = async () => {
      try {
        console.log('[BibleData] Initializing...');
        updateStatus({ progress: 10, message: 'Opening local database...' });
        await db.openDB();
        updateStatus({ progress: 15, message: 'Database opened successfully.' });

        updateStatus({ progress: 20, message: 'Fetching available Bible versions...' });
        const response = await fetch(BASE + 'bibles/index.json');
        if (!response.ok) throw new Error('Failed to fetch Bible index.');
        const versions: BibleVersion[] = await response.json();
        // Also list translations the user added from the online library (stored on-device).
        const stored = await db.getAllStoredVersionsInfo();
        const library: BibleVersion[] = stored.filter(v => v.source === 'ao' && v.processed)
          .map(v => ({ id: v.id, name: v.name, language: v.language, dir: v.dir, license: v.license, source: 'ao' as const }));
        setAvailableVersions([...versions, ...library.filter(l => !versions.some(v => v.id === l.id))]);
        updateStatus({ progress: 30, message: `Version index loaded. Found ${versions.length} versions.` });

        updateStatus({ progress: 40, message: 'Checking for installed versions...' });
        const storedVersions = await updateStorageVersions();
        updateStatus({ progress: 45, message: `Found ${storedVersions.filter(v => v.processed).length} fully installed version(s).` });

        const hasAnyVersionInstalled = storedVersions.some(v => v.processed);

        if (!hasAnyVersionInstalled) {
          console.log('[BibleData] No versions installed. Starting first-time setup.');
          updateStatus({ progress: 50, message: 'No versions installed. Performing first-time setup...' });
          await downloadVersion('kjv'); // Automatically download KJV
        } else {
          console.log('[BibleData] At least one version is installed.');
          updateStatus({ progress: 100, message: `Ready to read.` });
        }

      } catch (e: any) {
        const errorMsg = `Initialization Error: ${e.message}`;
        console.error('[BibleData] Initialization Error:', e);
        setError(errorMsg);
        updateStatus({ message: errorMsg, isProcessing: false });
      } finally {
        console.log('[BibleData] Core initialization complete.');
        updateStatus({ message: 'Core initialization complete.' });
        setIsInitialized(true);
      }
    };
    initialize();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const loadVersionData = async () => {
      if (!isInitialized || !selectedVersionId) {
        console.log(`[BibleData] Skipping loadVersionData. isInitialized: ${isInitialized}, selectedVersionId: ${selectedVersionId}`);
        return;
      }
      console.log(`[BibleData] Loading data for version: ${selectedVersionId}`);

      setLoading(true);
      setError(null);
      setCurrentBookContent(null);
      setBooks([]);

      const versionInfo = await db.getStoredVersionInfo(selectedVersionId);
      if (versionInfo?.processed) {
        console.log(`[BibleData] Version ${selectedVersionId} is installed. Loading book list.`);
        setBooks(versionInfo.bookList);
        setLoading(false);
      } else {
        console.log(`[BibleData] Version ${selectedVersionId} is not installed. Triggering download.`);
        try {
          await downloadVersion(selectedVersionId);
          // After download, this effect will re-run because storageStatus.versions changes,
          // and this time it will find the processed version.
        } catch (e) {
          const errorMsg = `Could not install ${selectedVersionId.toUpperCase()}. Please check your connection and try again.`;
          console.error(`[BibleData] Download failed during loadVersionData:`, e);
          setError(errorMsg);
          setLoading(false);
        }
      }
    };
    loadVersionData();
  }, [isInitialized, selectedVersionId, storageStatus.versions, downloadVersion]);

  /** Stores a translation downloaded from the online library so it works offline from then on. */
  const installLibraryVersion = useCallback(async (meta: BibleVersion, books: Book[]) => {
    const bookList: BibleBook[] = [];
    for (const book of books) {
      await db.storeBook(meta.id, book);
      bookList.push({ name: book.name, chapters: book.chapters.length });
    }
    await db.storeVersionInfo({ id: meta.id, name: meta.name, processed: true, bookList, language: meta.language, dir: meta.dir, license: meta.license, source: 'ao' });
    setAvailableVersions(prev => prev.some(v => v.id === meta.id) ? prev : [...prev, meta]);
    await updateStorageVersions();
  }, [updateStorageVersions]);

  const getBookContent = useCallback(async (bookName: string): Promise<Book | null> => {
    console.log(`[BibleData] getBookContent for ${selectedVersionId} - ${bookName}`);
    return await db.getStoredBook(selectedVersionId, bookName);
  }, [selectedVersionId]);

  useEffect(() => {
    const loadBookContent = async () => {
      if (currentBookName && books.length > 0) {
        console.log(`[BibleData] Loading content for book: ${currentBookName}`);
        setLoading(true);
        const bookData = await getBookContent(currentBookName);
        setCurrentBookContent(bookData);
        if (!bookData) {
          const errorMsg = `Could not find content for ${currentBookName}. The version might not be fully installed.`;
          console.error(`[BibleData]`, errorMsg);
          setError(errorMsg);
        }
        setLoading(false);
      }
    };
    loadBookContent();
  }, [currentBookName, books, getBookContent]);

  return {
    isInitialized,
    availableVersions,
    books,
    currentBookContent,
    loading,
    error,
    storageStatus,
    downloadVersion,
    removeVersion,
    installLibraryVersion,
    getBookContent,
  };
};