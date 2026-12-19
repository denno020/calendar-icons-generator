import type { StateCreator } from 'zustand';
import { setDefaultOptions } from 'date-fns';
import { enUS } from 'date-fns/locale';
import type { AppState } from '../useAppStore';

// We'll calculate the locale object in the selector or component
// For now, we just store the locale string to keep it serializable if needed
// Or we can store the locale object directly if we don't care about serialization persistence right now.
// Legacy app stored 'locale' string in LocalStore.

export interface I18nSlice {
	locale: string;
	setLocale: (locale: string) => void;
}

export const createI18nSlice: StateCreator<
	AppState,
	[],
	[],
	I18nSlice
> = (set) => ({
	locale: 'en-US',
	setLocale: (locale) => {
		// We will handle the actual locale import logic in the component that consumes this
		// or a middleware/listener, since we need to dynamically import date-fns locales.
		set({ locale });
	},
});
