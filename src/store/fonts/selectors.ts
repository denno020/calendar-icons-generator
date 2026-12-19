import type { FontsState } from '@/store/fonts/types';

// STUB(WS2): WS2-08 owns and tests this. It's here so WS5b's ConnectedFontPicker can build against it.

let lastCustom: readonly string[] | undefined;
let lastSystem: readonly string[] | undefined;
let lastAvailable: readonly string[] = [];

/**
 * `[...customFonts, ...systemFonts]` (02 §10), without the generic families the picker pins.
 * Memoised on the two lists, so a component can select it without re-rendering on every store change.
 */
export const selectAvailableFonts = ({
  customFonts,
  systemFonts
}: FontsState): readonly string[] => {
  if (customFonts !== lastCustom || systemFonts !== lastSystem) {
    lastCustom = customFonts;
    lastSystem = systemFonts;
    lastAvailable = [...customFonts, ...systemFonts];
  }
  return lastAvailable;
};
