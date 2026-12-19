import { create } from 'zustand';
import { normalizeLocale } from '@/domain/format/locale';
import type { PreferencesState } from '@/store/preferences/types';

// STUB(WS2): defaults only, nothing persisted. WS2-05 reads and writes the legacy keys and picks the first-visit locale (L4).
export const usePreferencesStore = create<PreferencesState>()((set) => ({
  theme: 'system',
  locale: normalizeLocale('en'),
  setTheme: (theme) => {
    set({ theme });
  },
  setLocale: (locale) => {
    set({ locale });
  }
}));
