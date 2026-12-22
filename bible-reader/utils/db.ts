import { BibleBook, Book } from '../types';

export const DB_NAME = 'bible-reader-db';
export const DB_VERSION = 1;
export const STORE_VERSIONS = 'versions';
export const STORE_BOOKS = 'books';

let dbInstance: IDBDatabase | null = null;

export const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (dbInstance) {
      // console.log('[DB] Returning existing DB instance.');
      return resolve(dbInstance);
    }
    console.log('[DB] Opening new DB connection...');
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = (e) => {
      console.error('[DB] Error opening DB:', e);
      reject("Error opening DB");
    };
    request.onsuccess = () => {
      console.log('[DB] DB connection successful.');
      dbInstance = request.result;
      resolve(dbInstance);
    };
    request.onupgradeneeded = (event) => {
      console.log('[DB] DB upgrade needed.');
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_VERSIONS)) {
        console.log(`[DB] Creating object store: ${STORE_VERSIONS}`);
        db.createObjectStore(STORE_VERSIONS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_BOOKS)) {
        console.log(`[DB] Creating object store: ${STORE_BOOKS}`);
        // key will be `${versionId}_${bookName}`
        db.createObjectStore(STORE_BOOKS, { keyPath: 'key' });
      }
    };
  });
};

const performTransaction = <T>(storeName: string, mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>, actionName: string): Promise<T> => {
    return openDB().then(db => {
        return new Promise<T>((resolve, reject) => {
            // console.log(`[DB] Starting transaction on '${storeName}' in '${mode}' mode for action: ${actionName}`);
            const transaction = db.transaction(storeName, mode);
            const store = transaction.objectStore(storeName);
            const request = action(store);
            request.onsuccess = () => {
                // console.log(`[DB] Action '${actionName}' on store '${storeName}' successful.`);
                resolve(request.result);
            };
            request.onerror = () => {
                console.error(`[DB] Action '${actionName}' on store '${storeName}' failed:`, request.error);
                reject(request.error);
            };
        });
    });
};

export interface StoredVersionInfo {
  id: string;
  name: string;
  processed: boolean;
  bookList: BibleBook[];
  language?: string;
  dir?: 'ltr' | 'rtl';
  license?: string;
  source?: 'ao';
}

// Public DB methods for components
export const getAllStoredVersionsInfo = async (): Promise<StoredVersionInfo[]> => {
    console.log('[DB] Getting all stored versions info.');
    return performTransaction(STORE_VERSIONS, 'readonly', store => store.getAll(), 'getAllVersions');
};

export const getStoredBook = async (versionId: string, bookName: string): Promise<Book | null> => {
    const key = `${versionId}_${bookName}`;
    // console.log(`[DB] Getting stored book with key: ${key}`);
    const result = await performTransaction(STORE_BOOKS, 'readonly', store => store.get(key), `getBook: ${key}`);
    return result ? result.content : null;
};

// Internal DB methods for data management
export const getStoredVersionInfo = (versionId: string): Promise<StoredVersionInfo> => {
    console.log(`[DB] Getting stored version info for: ${versionId}`);
    return performTransaction(STORE_VERSIONS, 'readonly', store => store.get(versionId), `getVersion: ${versionId}`);
};

export const storeVersionInfo = (versionInfo: StoredVersionInfo) => {
    console.log(`[DB] Storing version info for: ${versionInfo.id}`);
    return performTransaction(STORE_VERSIONS, 'readwrite', store => store.put(versionInfo), `storeVersion: ${versionInfo.id}`);
};

export const storeBook = (versionId: string, book: Book) => {
    const key = `${versionId}_${book.name}`;
    // console.log(`[DB] Storing book with key: ${key}`);
    return performTransaction(STORE_BOOKS, 'readwrite', store => store.put({ key, content: book }), `storeBook: ${key}`);
};

export const deleteVersionInfo = (versionId: string) => {
    console.log(`[DB] Deleting version info for: ${versionId}`);
    return performTransaction(STORE_VERSIONS, 'readwrite', store => store.delete(versionId), `deleteVersion: ${versionId}`);
};

export const deleteBooksForVersion = async (versionId: string, bookList: BibleBook[]) => {
    console.log(`[DB] Deleting all books for version: ${versionId}`);
    const db = await openDB();
    return new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(STORE_BOOKS, 'readwrite');
        const store = transaction.objectStore(STORE_BOOKS);
        transaction.oncomplete = () => {
            console.log(`[DB] Book deletion transaction completed for ${versionId}.`);
            resolve();
        };
        transaction.onerror = () => {
            console.error(`[DB] Book deletion transaction failed for ${versionId}:`, transaction.error);
            reject(transaction.error);
        };
        for (const book of bookList) {
            const key = `${versionId}_${book.name}`;
            store.delete(key);
        }
    });
};