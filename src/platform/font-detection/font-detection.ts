import { createMemoryFontDetector } from '@/platform/font-detection/memory-font-detector';
import type { FontDetector } from '@/platform/font-detection/types';

// STUB(WS2): knows only the generic families. WS2-07 measures candidates with canvas measureText, in chunks.
export const fontDetector: FontDetector = createMemoryFontDetector([
  'sans-serif',
  'serif',
  'monospace'
]);
