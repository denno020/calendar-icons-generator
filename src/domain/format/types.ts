// Contract (04 §3.2), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.
// Text comes from Intl plus small curated rules, never from a date library (ADR-005). The formatter is synchronous and
// takes its locale explicitly: there's no global locale.

import type { CalendarDate } from '@/domain/calendar/types';
import type { DateFormat, Design, DesignStyle } from '@/domain/design/types';

/** A canonical BCP-47 tag (`en-AU`, `zh-Hant-TW`). Only `normalizeLocale` makes one. */
export type Locale = string & { readonly __brand: 'BCP47' };

export type DateTextFormatter = {
  readonly locale: Locale;
  /** The header label for `date` (02 §5): weekday or month name, full / mid / two-letter. */
  headerLabel(date: CalendarDate, design: Pick<Design, 'style' | 'headerLabel'>): string;
  /** The date text (02 §5): `05` / `5` / `5th` in dates style, `01` / `1` / `1st` (the month number) in months style. */
  dateText(date: CalendarDate, style: DesignStyle, format: DateFormat): string;
  /** The zip folder of a date icon, and the file name of a month icon (02 §7): `01 January`. */
  monthFolder(date: CalendarDate): string;
  /** The file name of a blank weekday icon (02 §7): `Sunday`. */
  weekdayName(date: CalendarDate): string;
};

/** L3: each locale is labelled in its own language and in English. */
export type LocaleOption = {
  readonly code: Locale;
  readonly nativeLabel: string;
  readonly englishLabel: string;
};

// formatter.ts
/** Synchronous, cached per locale. */
export type CreateFormatter = (locale: Locale) => DateTextFormatter;

// locale.ts
/** Legacy moment-style codes and browser tags → canonical BCP-47: `en_AU` → `en-AU`. Anything invalid → `en`. */
export type NormalizeLocale = (raw: string) => Locale;
/** Every locale the picker offers, sorted by label. */
export type SupportedLocales = () => readonly LocaleOption[];
