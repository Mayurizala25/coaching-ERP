import {
  ADMIN_DATA_STORAGE_KEY,
  AdminDataError,
  createAdminDataService,
  type AdminDataService,
  type KeyValueStorage,
} from "@coaching-erp/shared";

export const ADMIN_DATA_CHANGE_EVENT = "coaching-erp-admin-data-change";

export function createBrowserKeyValueStorage(): KeyValueStorage {
  if (typeof window === "undefined") {
    throw new AdminDataError("storage-unavailable", "Browser storage is unavailable.");
  }
  return {
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
  };
}

export function createBrowserAdminDataService(): AdminDataService {
  if (typeof window === "undefined") {
    throw new AdminDataError(
      "storage-unavailable",
      "Local Admin data is available only in a browser.",
    );
  }

  try {
    const browserStorage = createBrowserKeyValueStorage();
    const storage: KeyValueStorage = {
      getItem: browserStorage.getItem,
      setItem: (key, value) => {
        browserStorage.setItem(key, value);
        if (key === ADMIN_DATA_STORAGE_KEY) {
          window.dispatchEvent(new Event(ADMIN_DATA_CHANGE_EVENT));
        }
      },
    };
    return createAdminDataService(storage);
  } catch (error) {
    if (error instanceof AdminDataError) throw error;
    throw new AdminDataError(
      "storage-unavailable",
      "Browser localStorage is unavailable.",
    );
  }
}
