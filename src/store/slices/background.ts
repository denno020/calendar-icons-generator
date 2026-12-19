import type { StateCreator } from 'zustand';
import displayDefaults from '../../displayDefaults';
import type { AppState } from '../useAppStore';

export interface BackgroundSlice {
    backgroundColor: string;
    setBackgroundColor: (color: string) => void;
    borderRadius: number;
    setBorderRadius: (radius: number) => void;
}

export const createBackgroundSlice: StateCreator<
    AppState,
    [],
    [],
    BackgroundSlice
> = (set) => ({
    backgroundColor: displayDefaults.backgroundColor,
    setBackgroundColor: (backgroundColor) => set({ backgroundColor }),
    borderRadius: displayDefaults.radius,
    setBorderRadius: (borderRadius) => set({ borderRadius }),
});
