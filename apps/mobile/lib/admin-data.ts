import type * as SQLite from "expo-sqlite";
import {
  createAdminDataService,
  DEMO_STUDENT_BATCH_CODE,
  ensureDemoStudentData,
  type AdminDataService,
  type KeyValueStorage,
} from "@coaching-erp/shared";
import {
  finishLoginTiming,
  loginTimingNow,
} from "./login-timing";

let database: SQLite.SQLiteDatabase | undefined;
let storage: KeyValueStorage | undefined;
let adminDataService: AdminDataService | undefined;
const ADMIN_THEME_STORAGE_KEY = "coaching-erp-admin-theme";
const TEACHER_THEME_STORAGE_KEY = "coaching-erp-teacher-theme";

function getDatabase() {
  if (!database) {
    const startedAt = loginTimingNow();
    // Keep Expo SQLite's native module unloaded until storage is first used.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const sqlite = require("expo-sqlite") as typeof SQLite;
    if (typeof sqlite.openDatabaseSync !== "function") {
      throw new Error(
        "Expo SQLite is missing openDatabaseSync. Use an SDK 58-compatible Expo Go client.",
      );
    }
    const openedDatabase = sqlite.openDatabaseSync(
      "coaching-erp-admin-demo.db",
    );
    if (
      typeof openedDatabase.execSync !== "function" ||
      typeof openedDatabase.getFirstSync !== "function" ||
      typeof openedDatabase.runSync !== "function"
    ) {
      throw new Error(
        "Expo SQLite is missing required synchronous APIs. Use an SDK 58-compatible Expo Go client.",
      );
    }
    database = openedDatabase;
    database.execSync(
      "CREATE TABLE IF NOT EXISTS admin_demo_storage (storage_key TEXT PRIMARY KEY NOT NULL, storage_value TEXT NOT NULL);",
    );
    finishLoginTiming("sqlite_open_and_schema", startedAt);
  }
  return database;
}

function createStorage(): KeyValueStorage {
  return (storage ??= {
    getItem(key) {
      const startedAt = loginTimingNow();
      const row = getDatabase().getFirstSync<{ storage_value: string }>(
        "SELECT storage_value FROM admin_demo_storage WHERE storage_key = ?;",
        key,
      );
      if (key === "coaching-erp-local-auth-v1") {
        finishLoginTiming("sqlite_credential_read", startedAt);
      }
      return row?.storage_value ?? null;
    },
    setItem(key, value) {
      const startedAt = loginTimingNow();
      getDatabase().runSync(
        "INSERT OR REPLACE INTO admin_demo_storage (storage_key, storage_value) VALUES (?, ?);",
        key,
        value,
      );
      if (key === "coaching-erp-local-auth-v1") {
        finishLoginTiming("sqlite_credential_write", startedAt);
      }
    },
  });
}

export type AdminTheme = "dark" | "light";

export function readMobileAdminTheme(): AdminTheme {
  const savedTheme = createStorage().getItem(ADMIN_THEME_STORAGE_KEY);
  return savedTheme === "dark" ? "dark" : "light";
}

export function writeMobileAdminTheme(theme: AdminTheme) {
  createStorage().setItem(ADMIN_THEME_STORAGE_KEY, theme);
}

export function readMobileTeacherTheme(): AdminTheme {
  return createStorage().getItem(TEACHER_THEME_STORAGE_KEY) === "light"
    ? "light"
    : "dark";
}

export function writeMobileTeacherTheme(theme: AdminTheme) {
  createStorage().setItem(TEACHER_THEME_STORAGE_KEY, theme);
}

export function createMobileKeyValueStorage(): KeyValueStorage {
  return createStorage();
}

export function createMobileAdminDataService() {
  return (adminDataService ??= createAdminDataService(createStorage()));
}

export { DEMO_STUDENT_BATCH_CODE, ensureDemoStudentData };
