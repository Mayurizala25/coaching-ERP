import * as Crypto from "expo-crypto";
import type {
  LocalAuthRandomBytes,
  LocalAuthStorage,
} from "@coaching-erp/shared";

import { createMobileKeyValueStorage } from "./admin-data";

function isUsableRandomBytes(
  bytes: unknown,
  expectedLength: number,
): bytes is Uint8Array {
  if (!(bytes instanceof Uint8Array) || bytes.length !== expectedLength) {
    return false;
  }
  if (expectedLength < 8) return true;
  return bytes.some((value) => value !== 0);
}

function randomBytesFromCryptoUuid(byteCount: number): Uint8Array {
  const result = new Uint8Array(byteCount);
  let offset = 0;

  while (offset < byteCount) {
    const hex = Crypto.randomUUID().replace(/-/g, "");
    // Extract only the 30 random hex nibbles (15 bytes) from a v4 UUID,
    // skipping the fixed version nibble (index 12) and variant nibble (index 16).
    const randomHex = hex.slice(0, 12) + hex.slice(13, 16) + hex.slice(17, 32);
    for (let index = 0; index + 1 < randomHex.length && offset < byteCount; index += 2) {
      const parsed = Number.parseInt(randomHex.slice(index, index + 2), 16);
      if (Number.isNaN(parsed)) {
        throw new Error("UUID random generator returned invalid hex bytes.");
      }
      result[offset] = parsed;
      offset += 1;
    }
  }

  return result;
}

function fillSyncRandomBytes(target: Uint8Array): Uint8Array {
  const byteCount = target.length;
  if (byteCount === 0) return target;

  if (typeof Crypto.getRandomValues === "function") {
    try {
      const candidate = new Uint8Array(byteCount);
      Crypto.getRandomValues(candidate);
      if (isUsableRandomBytes(candidate, byteCount)) {
        target.set(candidate);
        return target;
      }
    } catch {
      // Fall through to additional providers.
    }
  }

  if (typeof Crypto.getRandomBytes === "function") {
    try {
      const candidate = Crypto.getRandomBytes(byteCount);
      if (isUsableRandomBytes(candidate, byteCount)) {
        target.set(candidate);
        return target;
      }
    } catch {
      // Fall through to UUID CSPRNG fallback.
    }
  }

  if (typeof Crypto.randomUUID === "function") {
    const candidate = randomBytesFromCryptoUuid(byteCount);
    if (isUsableRandomBytes(candidate, byteCount)) {
      target.set(candidate);
      return target;
    }
  }

  throw new Error("Secure random number generation is unavailable on this device.");
}

function ensureGlobalCryptoGetRandomValues() {
  const scope = globalThis as {
    crypto?: { getRandomValues?: <T extends ArrayBufferView>(array: T) => T };
  };
  if (scope.crypto && typeof scope.crypto.getRandomValues === "function") {
    return;
  }

  const getRandomValues = <T extends ArrayBufferView>(array: T): T => {
    const view = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    fillSyncRandomBytes(view);
    return array;
  };

  if (scope.crypto && typeof scope.crypto === "object") {
    try {
      scope.crypto.getRandomValues = getRandomValues;
      return;
    } catch {
      // If crypto object is frozen, replace property if configurable.
    }
  }

  try {
    Object.defineProperty(globalThis, "crypto", {
      value: { ...(scope.crypto ?? {}), getRandomValues },
      configurable: true,
      writable: true,
    });
  } catch {
    // Callers still receive mobileSecureRandomBytes explicitly.
  }
}

ensureGlobalCryptoGetRandomValues();

export const mobileSecureRandomBytes: LocalAuthRandomBytes = async (byteCount) => {
  if (!Number.isInteger(byteCount) || byteCount < 0) {
    throw new Error("Secure random generator received an invalid byte count.");
  }
  if (byteCount === 0) return new Uint8Array(0);

  if (typeof Crypto.getRandomBytesAsync === "function") {
    try {
      const candidate = await Crypto.getRandomBytesAsync(byteCount);
      if (isUsableRandomBytes(candidate, byteCount)) {
        return candidate;
      }
    } catch {
      // Fall through to synchronous native/WebCrypto/UUID fallbacks.
    }
  }

  const scope = globalThis as {
    crypto?: { getRandomValues?: (array: Uint8Array) => Uint8Array };
  };
  if (scope.crypto && typeof scope.crypto.getRandomValues === "function") {
    try {
      const candidate = new Uint8Array(byteCount);
      scope.crypto.getRandomValues(candidate);
      if (isUsableRandomBytes(candidate, byteCount)) {
        return candidate;
      }
    } catch {
      // Fall through to Expo sync providers.
    }
  }

  return fillSyncRandomBytes(new Uint8Array(byteCount));
};

export function createMobileCredentialStorage(): LocalAuthStorage {
  const storage = createMobileKeyValueStorage();
  return {
    getItem: (key) => storage.getItem(key),
    setItem: (key, value) => storage.setItem(key, value),
  };
}
