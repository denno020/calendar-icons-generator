import type { StateCreator } from 'zustand';
import displayDefaults from '../../displayDefaults';
import type { AppState } from '../useAppStore';

export interface HeaderSlice {
	isHeaderActive: boolean;
	setIsHeaderActive: (active: boolean) => void;
	headerColor: string;
	setHeaderColor: (color: string) => void;
	headerHeightFactor: number;
	setHeaderHeightFactor: (factor: number) => void;
	headerHeightPercentage: number;
	setHeaderHeightPercentage: (percentage: number) => void;
	headerLabelType: string;
	setHeaderLabelType: (type: string) => void;

	// Header Label
	headerLabelFormat: string;
	setHeaderLabelFormat: (format: string) => void;
	headerLabelFontSizeFactor: number;
	setHeaderLabelFontSizeFactor: (factor: number) => void;
	headerLabelFont: string;
	setHeaderLabelFont: (font: string) => void;
	isHeaderLabelActive: boolean;
	setIsHeaderLabelActive: (active: boolean) => void;
	headerLabelColor: string;
	setHeaderLabelColor: (color: string) => void;
	headerLabelFontSizePercentage: number;
	setHeaderLabelFontSizePercentage: (percentage: number) => void;
}

export const createHeaderSlice: StateCreator<
	AppState,
	[],
	[],
	HeaderSlice
> = (set) => ({
	isHeaderActive: displayDefaults.isHeaderActive,
	setIsHeaderActive: (isHeaderActive) => set({ isHeaderActive }),
	headerColor: displayDefaults.headerColor,
	setHeaderColor: (headerColor) => set({ headerColor }),
	headerHeightFactor: displayDefaults.headerHeightFactor,
	setHeaderHeightFactor: (headerHeightFactor) => set({ headerHeightFactor }),
	headerHeightPercentage: displayDefaults.headerHeightPercentage,
	setHeaderHeightPercentage: (headerHeightPercentage) =>
		set({ headerHeightPercentage }),
	headerLabelType: displayDefaults.headerLabelType,
	setHeaderLabelType: (headerLabelType) => set({ headerLabelType }),

	headerLabelFormat: displayDefaults.headerLabelFormat,
	setHeaderLabelFormat: (headerLabelFormat) => set({ headerLabelFormat }),
	headerLabelFontSizeFactor: displayDefaults.headerLabelFontSizeFactor,
	setHeaderLabelFontSizeFactor: (headerLabelFontSizeFactor) =>
		set({ headerLabelFontSizeFactor }),
	headerLabelFont: displayDefaults.headerLabelFont,
	setHeaderLabelFont: (headerLabelFont) => set({ headerLabelFont }),
	isHeaderLabelActive: displayDefaults.isHeaderLabelActive,
	setIsHeaderLabelActive: (isHeaderLabelActive) => set({ isHeaderLabelActive }),
	headerLabelColor: displayDefaults.headerLabelColor,
	setHeaderLabelColor: (headerLabelColor) => set({ headerLabelColor }),
	headerLabelFontSizePercentage: displayDefaults.headerLabelFontSizePercentage,
	setHeaderLabelFontSizePercentage: (headerLabelFontSizePercentage) =>
		set({ headerLabelFontSizePercentage }),
});
