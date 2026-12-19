// Contract (04 §3.4), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.

import type { Locale } from '@/domain/format/types';
import type { ThemePreference } from '@/platform/theme/types';

/** Persisted under the legacy localStorage keys `isDarkMode` and `preferredLocale` (02 §9). */
export type PreferencesState = {
  theme: ThemePreference;
  locale: Locale;
  setTheme: (theme: ThemePreference) => void;
  /** Applies live, with no reload (L5, Q8). */
  setLocale: (locale: Locale) => void;
};
