import { addDays } from '@/domain/calendar/calendar-date';
import type { CalendarDate, IconSetFor, IconSpec, PreviewSetFor } from '@/domain/calendar/types';

// STUB(WS1): enough of 02 §6 for the stub UI to show icons. WS1-01 implements and tests the full rules.

const monthsOf = (year: number): IconSpec[] =>
  Array.from({ length: 12 }, (_, i) => ({ kind: 'month', date: { year, month: i + 1, day: 1 } }));

const daysOf = (year: number, month?: number): IconSpec[] => {
  const specs: IconSpec[] = [];
  for (
    let date: CalendarDate = { year, month: month ?? 1, day: 1 };
    date.year === year && (month === undefined || date.month === month);
    date = addDays(date, 1)
  ) {
    specs.push({ kind: 'date', date });
  }
  return specs;
};

export const iconSetFor: IconSetFor = ({ style, year }) =>
  style === 'months' ? monthsOf(year) : daysOf(year);

export const previewSetFor: PreviewSetFor = ({ style, year, today }) =>
  style === 'months' ? monthsOf(year) : daysOf(year, today.month);
