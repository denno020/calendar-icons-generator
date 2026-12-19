import type { StateCreator } from 'zustand';
import displayDefaults from '../../displayDefaults';
import type { AppState } from '../useAppStore';

export interface OutlineSlice {
    isOutlineActive: boolean;
    setIsOutlineActive: (active: boolean) => void;
    outlineColor: string;
    setOutlineColor: (color: string) => void;
    outlineWidth: number;
    setOutlineWidth: (width: number) => void;
}

export const createOutlineSlice: StateCreator<
    AppState,
    [],
    [],
    OutlineSlice
> = (set) => ({
    isOutlineActive: displayDefaults.isOutlineActive,
    setIsOutlineActive: (isOutlineActive) => set({ isOutlineActive }),
    outlineColor: displayDefaults.outlineColor,
    setOutlineColor: (outlineColor) => set({ outlineColor }),
    outlineWidth: displayDefaults.outlineWidth,
    setOutlineWidth: (outlineWidth) => set({ outlineWidth }),
});
