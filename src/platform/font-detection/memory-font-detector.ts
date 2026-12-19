import type { FontDetector } from '@/platform/font-detection/types';

/** A `FontDetector` that reports exactly `installed`, for tests. */
export const createMemoryFontDetector = (installed: readonly string[]): FontDetector => {
  const fonts = new Set(installed);
  return {
    isInstalled: (font) => fonts.has(font),
    detectAll: (candidates, options) => {
      options?.signal?.throwIfAborted();
      return Promise.resolve(candidates.filter((font) => fonts.has(font)));
    }
  };
};
