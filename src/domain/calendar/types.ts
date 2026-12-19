// Contract (04 §3.2), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.
// Calendar maths is pure Date.UTC arithmetic: no time zone, no string parsing (ADR-005). The API mirrors
// Temporal.PlainDate so it can be swapped once every target browser ships Temporal.

import type { DesignStyle, HeaderLabelType } from '@/domain/design/types';

export type CalendarDate = {
  readonly year: number;
  /** 1–12 */
  readonly month: number;
  /** 1–31 */
  readonly day: number;
};

/** 0 = Sunday … 6 = Saturday, as `Date.prototype.getUTCDay`. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** `YYYY-MM-DD`, the PNG file name of a date icon (02 §7). */
export type IsoDate = `${number}-${string}-${string}`;

// calendar-date.ts
export type AddDays = (date: CalendarDate, days: number) => CalendarDate;
export type AddMonths = (date: CalendarDate, months: number) => CalendarDate;
export type DayOfWeek = (date: CalendarDate) => Weekday;
/** Midnight UTC on that day: `new Date(Date.UTC(year, month - 1, day))`. Format it with `timeZone: 'UTC'`. */
export type ToUtcInstant = (date: CalendarDate) => Date;
export type ToIsoDate = (date: CalendarDate) => IsoDate;

/** What an icon shows. Blank icons have no date text (legacy `skipDate`, 02 §6). */
export type IconKind = 'date' | 'month' | 'blank-weekday' | 'blank-month';
export type IconSpec = { readonly kind: IconKind; readonly date: CalendarDate };

export type IconSetOptions = {
  readonly style: DesignStyle;
  readonly labelType: HeaderLabelType;
  readonly year: number;
  readonly includeBlanks: boolean;
};
export type PreviewSetOptions = {
  readonly style: DesignStyle;
  readonly year: number;
  readonly today: CalendarDate;
};

// icon-sets.ts (02 §6)
/** The export set: every day (or the 1st of every month) of `year`, then the blanks when asked for. */
export type IconSetFor = (options: IconSetOptions) => readonly IconSpec[];
/** The Generate dialog's strip: dates → every day of today's month in `year`; months → Jan…Dec of `year` (Q5 fixed). */
export type PreviewSetFor = (options: PreviewSetOptions) => readonly IconSpec[];
