import type { StateCreator } from 'zustand';
import type { AppState } from '../useAppStore';

export interface FontsSlice {
    customFonts: string[];
    storedSystemFonts: string[];
    availableFonts: string[]; // Computed property in component or use selector
    setCustomFonts: (fonts: string[]) => void;
    setStoredSystemFonts: (fonts: string[]) => void;
    addCustomFont: (font: string) => void;
    removeCustomFont: (font: string) => void;
}

export const createFontsSlice: StateCreator<
    AppState,
    [],
    [],
    FontsSlice
> = (set, get) => ({
    customFonts: [],
    storedSystemFonts: [],
    availableFonts: [], // Placeholder, filtering/merging usually done in selector or computed
    setCustomFonts: (customFonts) => set({ customFonts }),
    setStoredSystemFonts: (storedSystemFonts) => set({ storedSystemFonts }),
    addCustomFont: (newFont) =>
        set((state) => ({ customFonts: [newFont, ...state.customFonts] })),
    removeCustomFont: (font) =>
        set((state) => ({
            customFonts: state.customFonts.filter((f) => f !== font),
        })),
});
