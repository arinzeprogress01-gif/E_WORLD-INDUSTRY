const CACHE_PREFIX = "eworld-world-cache";
const DEFAULT_TTL = 5 * 60 * 1000;

/**
 * Small cache for non-sensitive world configuration/content.
 * Do not store auth tokens, private messages, payment details or personal records here.
 */
export function createWorldCache({ ttl = DEFAULT_TTL, storage } = {}) {
  const memory = new Map();
  const backingStore = storage ?? (typeof sessionStorage !== "undefined" ? sessionStorage : null);

  function keyFor(key) {
    return `${CACHE_PREFIX}:v1:${key}`;
  }

  return {
    get(key) {
      const memoryEntry = memory.get(key);
      if (memoryEntry && memoryEntry.expiresAt > Date.now()) return memoryEntry.value;
      if (!backingStore) return null;

      try {
        const raw = backingStore.getItem(keyFor(key));
        if (!raw) return null;
        const entry = JSON.parse(raw);
        if (!entry || entry.expiresAt <= Date.now()) {
          backingStore.removeItem(keyFor(key));
          return null;
        }
        memory.set(key, entry);
        return entry.value;
      } catch {
        return null;
      }
    },

    set(key, value, customTtl = ttl) {
      const entry = { value, expiresAt: Date.now() + Math.max(0, customTtl) };
      memory.set(key, entry);
      try {
        backingStore?.setItem(keyFor(key), JSON.stringify(entry));
      } catch {
        // Storage may be full or unavailable; the in-memory cache still works.
      }
      return value;
    },

    delete(key) {
      memory.delete(key);
      try { backingStore?.removeItem(keyFor(key)); } catch { /* no-op */ }
    },

    clear() {
      memory.clear();
      if (!backingStore) return;
      try {
        const keys = [];
        for (let i = 0; i < backingStore.length; i += 1) {
          const key = backingStore.key(i);
          if (key?.startsWith(`${CACHE_PREFIX}:v1:`)) keys.push(key);
        }
        keys.forEach((key) => backingStore.removeItem(key));
      } catch {
        // Storage may be unavailable.
      }
    },
  };
}

export const worldCache = createWorldCache();
