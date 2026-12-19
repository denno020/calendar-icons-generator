import { create } from 'zustand';
import { createBackgroundSlice, type BackgroundSlice } from './slices/background';
import { createDateSlice, type DateSlice } from './slices/date';
import { createFontsSlice, type FontsSlice } from './slices/fonts';
import { createHeaderSlice, type HeaderSlice } from './slices/header';
import { createOutlineSlice, type OutlineSlice } from './slices/outline';
import { createI18nSlice, type I18nSlice } from './slices/i18n';
import { createAlertsSlice, type AlertsSlice } from './slices/alerts';

export type AppState = BackgroundSlice &
    DateSlice &
    FontsSlice &
    HeaderSlice &
    OutlineSlice &
    I18nSlice &
    AlertsSlice & {
        isLoading: boolean;
        setIsLoading: (isLoading: boolean) => void;
        includeEmptyDays: boolean;
        setIncludeEmptyDays: (include: boolean) => void;
        designStyle: 'dates' | 'months';
        toggleDesignStyle: () => void;
        displayCalendarYear: number;
        setDisplayCalendarYear: (year: number) => void;
        handleChangeFactorValue: (percentage: number, setter: (val: number) => void) => void;
        isDarkModeEnabled: boolean;
        setIsDarkModeEnabled: (enabled: boolean) => void;
    };

export const useAppStore = create<AppState>()((...a) => ({
    ...createBackgroundSlice(...a),
    ...createDateSlice(...a),
    ...createFontsSlice(...a),
    ...createHeaderSlice(...a),
    ...createOutlineSlice(...a),
    ...createI18nSlice(...a),
    ...createAlertsSlice(...a),

    isLoading: true,
    setIsLoading: (isLoading) => a[0]({ isLoading }),
    includeEmptyDays: false,
    setIncludeEmptyDays: (includeEmptyDays) => a[0]({ includeEmptyDays }),
    designStyle: 'dates',
    toggleDesignStyle: () =>
        a[0]((state) => ({
            designStyle: state.designStyle === 'dates' ? 'months' : 'dates',
        })),
    displayCalendarYear: new Date().getFullYear(),
    setDisplayCalendarYear: (displayCalendarYear) => a[0]({ displayCalendarYear }),
    handleChangeFactorValue: (percentage, setter) => {
        const decimal = (100 / percentage);
        setter(parseFloat(decimal.toFixed(2)));
    },
    isDarkModeEnabled: false, // Default value, should ideally load from LocalStore?
    setIsDarkModeEnabled: (isDarkModeEnabled) => a[0]({ isDarkModeEnabled }),
}));
