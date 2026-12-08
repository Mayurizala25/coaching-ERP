import type { LocalAuthStorage } from "@coaching-erp/shared";

const DATABASE_NAME = "coaching-erp-local-auth";
const STORE_NAME = "credentials";
const DATABASE_VERSION = 1;
let databasePromise: Promise<IDBDatabase> | null = null;

function openAuthDatabase(): Promise<IDBDatabase> {
  if (typeof window === "undefined" || !window.indexedDB) {
    throw new Error("Browser IndexedDB is unavailable.");
  }
  if (databasePromise) return databasePromise;

  const opening = new Promise<IDBDatabase>((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Unable to open local credentials."));
  });
  databasePromise = opening.catch((error: unknown) => {
    databasePromise = null;
    throw error;
  });
  const result = databasePromise;
  if (!result) throw new Error("Unable to initialize local credentials.");
  return result;
}

export function createBrowserCredentialStorage(): LocalAuthStorage {
  return {
    async getItem(key) {
      const database = await openAuthDatabase();
      return new Promise((resolve, reject) => {
        const request = database
          .transaction(STORE_NAME, "readonly")
          .objectStore(STORE_NAME)
          .get(key);
        request.onsuccess = () =>
          resolve(typeof request.result === "string" ? request.result : null);
        request.onerror = () =>
          reject(request.error ?? new Error("Unable to read local credentials."));
      });
    },
    async setItem(key, value) {
      const database = await openAuthDatabase();
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, "readwrite");
        transaction.objectStore(STORE_NAME).put(value, key);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () =>
          reject(transaction.error ?? new Error("Unable to save local credentials."));
        transaction.onabort = () =>
          reject(transaction.error ?? new Error("Saving local credentials was cancelled."));
      });
    },
    async removeItem(key) {
      const database = await openAuthDatabase();
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction(STORE_NAME, "readwrite");
        transaction.objectStore(STORE_NAME).delete(key);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () =>
          reject(transaction.error ?? new Error("Unable to remove local credentials."));
        transaction.onabort = () =>
          reject(transaction.error ?? new Error("Removing local credentials was cancelled."));
      });
    },
  };
}
