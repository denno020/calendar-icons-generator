import type {
  AddDays,
  AddMonths,
  CalendarDate,
  DayOfWeek,
  IsoDate,
  ToIsoDate,
  ToUtcInstant,
  Weekday
} from '@/domain/calendar/types';

// STUB(WS1): minimal Date.UTC versions so the stubs run. WS1-01 replaces them, with the TZ-matrix tests (07 §6).

const fromUtcInstant = (instant: Date): CalendarDate => ({
  year: instant.getUTCFullYear(),
  month: instant.getUTCMonth() + 1,
  day: instant.getUTCDate()
});

export const toUtcInstant: ToUtcInstant = ({ year, month, day }) =>
  new Date(Date.UTC(year, month - 1, day));

export const addDays: AddDays = ({ year, month, day }, days) =>
  fromUtcInstant(new Date(Date.UTC(year, month - 1, day + days)));

export const addMonths: AddMonths = ({ year, month, day }, months) =>
  fromUtcInstant(new Date(Date.UTC(year, month - 1 + months, day)));

export const dayOfWeek: DayOfWeek = (date) => toUtcInstant(date).getUTCDay() as Weekday;

export const toIsoDate: ToIsoDate = ({ year, month, day }) =>
  `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` as IsoDate;
