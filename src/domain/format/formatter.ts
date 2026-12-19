import { dayOfWeek } from '@/domain/calendar/calendar-date';
import type { CalendarDate } from '@/domain/calendar/types';
import type { CreateFormatter } from '@/domain/format/types';

// STUB(WS1): English only, from fixed name tables, whatever the locale. WS1-02/03 replace it with Intl plus the
// curated locale rules (ADR-005).

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

const weekday = (date: CalendarDate): string => WEEKDAYS[dayOfWeek(date)] ?? '';
const month = (date: CalendarDate): string => MONTHS[date.month - 1] ?? '';
const twoDigits = (n: number): string => String(n).padStart(2, '0');
const ordinal = (n: number): string => {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
  return `${n}${suffix}`;
};

export const createFormatter: CreateFormatter = (locale) => ({
  locale,
  headerLabel: (date, { style, headerLabel }) => {
    const weekdays = style === 'dates' && headerLabel.type === 'days';
    const name = weekdays ? weekday(date) : month(date);
    if (headerLabel.format === 'full') return name;
    if (headerLabel.format === 'mid') return name.slice(0, 3);
    return weekday(date).slice(0, 2);
  },
  dateText: (date, style, format) => {
    const n = style === 'dates' ? date.day : date.month;
    if (format === 'full') return twoDigits(n);
    if (format === 'minimal') return String(n);
    return ordinal(n);
  },
  monthFolder: (date) => `${twoDigits(date.month)} ${month(date)}`,
  weekdayName: weekday
});
