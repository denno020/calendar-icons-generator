import { create } from 'zustand';
import type { FontsState } from '@/store/fonts/types';

// STUB(WS2): accepts any non-empty, new name without checking it's installed, and detects nothing. WS2-08 uses the
// FontDetector, persists both lists and records the detection timing.
export const useFontsStore = create<FontsState>()((set, get) => ({
  systemFonts: [],
  customFonts: [],
  detection: 'idle',
  addCustomFont: (name) => {
    const font = name.trim();
    if (font === '') return { ok: false, reason: 'empty' };
    if (get().customFonts.includes(font)) return { ok: false, reason: 'duplicate' };
    set(({ customFonts }) => ({ customFonts: [font, ...customFonts] }));
    return { ok: true };
  },
  removeCustomFont: (name) => {
    set(({ customFonts }) => ({ customFonts: customFonts.filter((font) => font !== name) }));
  },
  detectSystemFonts: () => {
    set({ detection: 'done' });
    return Promise.resolve();
  }
}));
