import type { KeyValueStorage } from '@/platform/storage/types';

/** An in-memory `KeyValueStorage`, for tests (seed it with legacy values) and as a fallback when `localStorage` throws. */
export const createMemoryStorage = (
  initial: Readonly<Record<string, string>> = {}
): KeyValueStorage => {
  const values = new Map(Object.entries(initial));
  return {
    get: (key) => values.get(key) ?? null,
    set: (key, value) => {
      values.set(key, value);
    },
    remove: (key) => {
      values.delete(key);
    }
  };
};
