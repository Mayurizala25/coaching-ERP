import { hmac } from "@noble/hashes/hmac";
import { sha256 } from "@noble/hashes/sha256";
import {
  bytesToHex,
  clean,
  randomBytes,
  utf8ToBytes,
} from "@noble/hashes/utils";

import type { AdminDataService } from "./admin-data";
import {
  normalizeLocalUserId,
  validateLocalPassword,
} from "./local-auth-helpers";

export {
  normalizeLocalUserId,
  validateLocalEmail,
  validateLocalPassword,
} from "./local-auth-helpers";

export const LOCAL_AUTH_STORE_KEY = "coaching-erp-local-auth-v1";

const HASH_ITERATIONS = 600_000;
const HASH_LENGTH = 32;
const PBKDF2_YIELD_CHECK_INTERVAL = 256;
const PBKDF2_YIELD_INTERVAL_MS = 32;

async function derivePbkdf2Sha256InChunks(
  password: Uint8Array,
  salt: Uint8Array,
): Promise<Uint8Array> {
  const prf = hmac.create(sha256, password);
  const prfSalt = prf._cloneInto().update(salt);
  const derivedKey = new Uint8Array(HASH_LENGTH);
  const blockIndex = new Uint8Array(4);
  new DataView(blockIndex.buffer).setUint32(0, 1, false);
  const u = new Uint8Array(prf.outputLen);
  let workingHmac: ReturnType<typeof hmac.create> | undefined;
  let lastYieldAt = Date.now();

  try {
    workingHmac = prfSalt._cloneInto(workingHmac);
    workingHmac.update(blockIndex).digestInto(u);
    derivedKey.set(u);

    for (let iteration = 1; iteration < HASH_ITERATIONS; iteration += 1) {
      workingHmac = prf._cloneInto(workingHmac);
      workingHmac.update(u).digestInto(u);
      for (let index = 0; index < derivedKey.length; index += 1) {
        derivedKey[index] ^= u[index];
      }

      if (iteration % PBKDF2_YIELD_CHECK_INTERVAL === 0) {
        const now = Date.now();
        if (now - lastYieldAt >= PBKDF2_YIELD_INTERVAL_MS) {
          // Yield to React Native's event loop so taps and rendering stay responsive.
          await new Promise<void>((resolve) => setTimeout(resolve, 0));
          lastYieldAt = Date.now();
        }
      }
    }

    return derivedKey;
  } finally {
    prf.destroy();
    prfSalt.destroy();
    workingHmac?.destroy();
    clean(blockIndex, u);
  }
}

async function derivePbkdf2Sha256(
  password: string,
  salt: Uint8Array,
): Promise<Uint8Array> {
  const passwordBytes = new Uint8Array(utf8ToBytes(password));
  const saltBytes = new Uint8Array(salt);
  const subtle = globalThis.crypto?.subtle;

  try {
    if (
      subtle &&
      typeof subtle.importKey === "function" &&
      typeof subtle.deriveBits === "function"
    ) {
      try {
        const baseKey = await subtle.importKey(
          "raw",
          passwordBytes,
          "PBKDF2",
          false,
          ["deriveBits"],
        );
        const derivedBits = await subtle.deriveBits(
          {
            name: "PBKDF2",
            salt: saltBytes,
            iterations: HASH_ITERATIONS,
            hash: "SHA-256",
          },
          baseKey,
          HASH_LENGTH * 8,
        );
        return new Uint8Array(derivedBits);
      } catch {
        // Fall back to chunked PBKDF2 if WebCrypto rejects this runtime.
      }
    }

    return await derivePbkdf2Sha256InChunks(passwordBytes, saltBytes);
  } finally {
    clean(passwordBytes, saltBytes);
  }
}

export interface LocalAuthStorage {
  getItem(key: string): string | null | Promise<string | null>;
  setItem(key: string, value: string): void | Promise<void>;
  removeItem?(key: string): void | Promise<void>;
}

export type LocalAuthRandomBytes = (
  byteCount: number,
) => Uint8Array | Promise<Uint8Array>;

const defaultLocalAuthRandomBytes: LocalAuthRandomBytes = (byteCount) =>
  randomBytes(byteCount);

async function getLocalAuthRandomBytes(
  byteCount: number,
  randomBytesProvider: LocalAuthRandomBytes,
): Promise<Uint8Array> {
  const bytes = await randomBytesProvider(byteCount);
  if (bytes.length !== byteCount) {
    throw new Error("Secure random generator returned an invalid byte count.");
  }
  return bytes;
}

export interface PasswordVerifier {
  salt: string;
  digest: string;
}

interface LocalAuthStore {
  version: 1;
  admin: { userId: string; verifier: PasswordVerifier } | null;
  teachers: Record<string, { userId: string; verifier: PasswordVerifier }>;
  demoCredentialsSeeded: boolean;
}

const emptyStore = (): LocalAuthStore => ({
  version: 1,
  admin: null,
  teachers: {},
  demoCredentialsSeeded: false,
});

export async function createPasswordVerifier(
  password: string,
  randomBytesProvider: LocalAuthRandomBytes = defaultLocalAuthRandomBytes,
): Promise<PasswordVerifier> {
  const passwordError = validateLocalPassword(password);
  if (passwordError) throw new Error(passwordError);

  const salt = await getLocalAuthRandomBytes(16, randomBytesProvider);
  const digest = await derivePbkdf2Sha256(password, salt);
  return { salt: bytesToHex(salt), digest: bytesToHex(digest) };
}

async function readStore(storage: LocalAuthStorage): Promise<LocalAuthStore> {
  const raw = await storage.getItem(LOCAL_AUTH_STORE_KEY);
  if (raw === null || raw.trim() === "") return emptyStore();

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error("Local authentication data is unreadable. Contact the Admin.");
  }

  if (
    typeof value !== "object" ||
    value === null ||
    !("version" in value) ||
    value.version !== 1 ||
    !("admin" in value) ||
    !("teachers" in value) ||
    typeof value.teachers !== "object" ||
    value.teachers === null ||
    ("demoCredentialsSeeded" in value &&
      typeof value.demoCredentialsSeeded !== "boolean") ||
    (value.admin !== null && !isCredential(value.admin))
  ) {
    throw new Error("Local authentication data is invalid. Contact the Admin.");
  }

  for (const credential of Object.values(value.teachers)) {
    if (!isCredential(credential)) {
      throw new Error("Local authentication data is invalid. Contact the Admin.");
    }
  }

  const parsed = value as Omit<LocalAuthStore, "demoCredentialsSeeded"> &
    Partial<Pick<LocalAuthStore, "demoCredentialsSeeded">>;
  return { ...parsed, demoCredentialsSeeded: parsed.demoCredentialsSeeded === true };
}

function isCredential(value: unknown): value is {
  userId: string;
  verifier: PasswordVerifier;
} {
  if (typeof value !== "object" || value === null) return false;
  if (!("userId" in value) || typeof value.userId !== "string") return false;
  if (!("verifier" in value) || typeof value.verifier !== "object" || !value.verifier) {
    return false;
  }
  const verifier = value.verifier;
  return (
    "salt" in verifier &&
    typeof verifier.salt === "string" &&
    "digest" in verifier &&
    typeof verifier.digest === "string"
  );
}

export async function saveTeacherPasswordVerifier(
  credentialStorage: LocalAuthStorage,
  service: AdminDataService,
  teacherId: string,
  verifier: PasswordVerifier,
): Promise<void> {
  const teacher = service.teachers.list().find(({ id }) => id === teacherId);
  if (!teacher) throw new Error("The Teacher record no longer exists.");

  const userId = normalizeLocalUserId(teacher.email);
  if (!userId) throw new Error("A Teacher email address is required to sign in.");

  const store = await readStore(credentialStorage);
  if (store.admin?.userId === userId) {
    throw new Error("This email is already used by the Admin account.");
  }
  if (
    Object.entries(store.teachers).some(
      ([id, credential]) => id !== teacherId && credential.userId === userId,
    )
  ) {
    throw new Error("This email is already used by another Teacher account.");
  }

  store.teachers[teacherId] = { userId, verifier };
  await credentialStorage.setItem(LOCAL_AUTH_STORE_KEY, JSON.stringify(store));
}

export async function removeTeacherPasswordVerifier(
  credentialStorage: LocalAuthStorage,
  teacherId: string,
): Promise<void> {
  const store = await readStore(credentialStorage);
  if (!(teacherId in store.teachers)) return;
  delete store.teachers[teacherId];
  await credentialStorage.setItem(LOCAL_AUTH_STORE_KEY, JSON.stringify(store));
}
