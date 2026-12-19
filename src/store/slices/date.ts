import type { StateCreator } from 'zustand';
import displayDefaults from '../../displayDefaults';
import type { AppState } from '../useAppStore';

export interface DateSlice {
    dateColor: string;
    setDateColor: (color: string) => void;
    dateFontSizeFactor: number;
    setDateFontSizeFactor: (factor: number) => void;
    dateFormat: string;
    setDateFormat: (format: string) => void;
    dateFont: string;
    setDateFont: (font: string) => void;
    dateFontSizePercentage: number;
    setDateFontSizePercentage: (percentage: number) => void;
}

export const createDateSlice: StateCreator<
    AppState,
    [],
    [],
    DateSlice
> = (set) => ({
    dateColor: displayDefaults.dateColor,
    setDateColor: (dateColor) => set({ dateColor }),
    dateFontSizeFactor: displayDefaults.dateFontSizeFactor,
    setDateFontSizeFactor: (dateFontSizeFactor) => set({ dateFontSizeFactor }),
    dateFormat: displayDefaults.dateFormat,
    setDateFormat: (dateFormat) => set({ dateFormat }),
    dateFont: displayDefaults.dateFont,
    setDateFont: (dateFont) => set({ dateFont }),
    dateFontSizePercentage: displayDefaults.dateFontSizePercentage,
    setDateFontSizePercentage: (dateFontSizePercentage) =>
        set({ dateFontSizePercentage }),
});
