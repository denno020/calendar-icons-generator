import type { Locale, NormalizeLocale, SupportedLocales } from '@/domain/format/types';

// STUB(WS1): swaps `_` for `-` and offers English only. WS1-04 canonicalises with Intl.getCanonicalLocales and lists
// every supported locale with its native and English labels (L3).

export const normalizeLocale: NormalizeLocale = (raw) =>
  (raw.trim().replaceAll('_', '-') || 'en') as Locale;

export const supportedLocales: SupportedLocales = () => [
  { code: normalizeLocale('en'), nativeLabel: 'English', englishLabel: 'English' }
];
