import appConfig from '../application-config';
// import { versionCompare } from '@/utilities/version-compare'; // Legacy unused?

export default class LocalStore {
    static GetStoredSystemFonts(): string[] {
        if (typeof localStorage === 'undefined') {
            return [];
        }

        const storedFontsString = localStorage.getItem('systemFonts');
        if (!storedFontsString) {
            return [];
        }

        try {
            return JSON.parse(storedFontsString);
        } catch (e) {
            return [];
        }
    }

    static SetStoredSystemFonts(fonts: string[]) {
        const fontsString = JSON.stringify(fonts);
        localStorage.setItem('systemFonts', fontsString);
    }

    static GetStoredFonts(): string[] {
        if (typeof localStorage === 'undefined') {
            return [];
        }

        const storedFontsString = localStorage.getItem('customFonts');
        if (!storedFontsString) {
            return [];
        }

        try {
            return JSON.parse(storedFontsString);
        } catch {
            return [];
        }
    }

    static SetStoredFonts(fonts: string[]) {
        const fontsString = JSON.stringify(fonts);
        localStorage.setItem('customFonts', fontsString);
    }

    static GetIsDarkMode(): boolean {
        if (typeof localStorage === 'undefined') {
            return false;
        }

        const isDarkMode = localStorage.getItem('isDarkMode');

        const prefersDark =
            typeof window === 'undefined'
                ? false
                : window.matchMedia('(prefers-color-scheme: dark)').matches;

        return !isDarkMode ? prefersDark : isDarkMode === 'true';
    }

    static SetIsDarkMode(isDarkMode: boolean) {
        if (!isDarkMode) {
            localStorage.removeItem('isDarkMode');
            return;
        }

        localStorage.setItem('isDarkMode', 'true');
    }

    static GetLocale(): string {
        if (typeof window === 'undefined') {
            return 'en';
        }

        const preferredLocale = localStorage.getItem('preferredLocale');
        if (preferredLocale !== null) {
            return preferredLocale;
        }

        if (navigator.languages && navigator.languages.length > 0) {
            return navigator.languages[0].replace('-', '_');
        }

        if (navigator.language) {
            return navigator.language.replace('-', '_');
        }

        return 'en';
    }

    static SetLocale(locale: string) {
        localStorage.setItem('preferredLocale', locale);
    }
}
