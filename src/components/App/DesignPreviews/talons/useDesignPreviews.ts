import { useMemo } from 'react';
import { useAppStore } from '../../../../store/useAppStore';
import { format, addMonths, addDays, getMonth, getYear, setDate, startOfMonth } from 'date-fns';

export const useDesignPreviews = () => {
    // Select state efficiently
    const { displayCalendarYear, designStyle } = useAppStore((state) => ({
        displayCalendarYear: state.displayCalendarYear || new Date().getFullYear(),
        designStyle: state.designStyle
    }));

    const currentMonth = new Date().getMonth(); // 0-indexed
    const currentYear = new Date().getFullYear();

    // Logic:
    // If designStyle is 'dates', we show the current month's days?
    // Legacy: startMonth = designStyle === 'dates' ? currentMonth (moment + 1) : 1.
    // Legacy iterated moment add(1, 'days' or 'months').
    // Legacy stop condition: 
    // if dates: iteratingMonth !== currentMonth (so show full current month)
    // if months: iteratingYear !== currentYear (so show full current year of months)

    // Let's implement this logic with date-fns

    const iconDates = useMemo(() => {
        // Construct start date
        // Legacy: displayCalendarYear, startMonth, 01.
        // If 'dates': startMonth is currentMonth.
        // If 'months': startMonth is 1 (January).

        let iteratingDate: Date;
        const targetYear = typeof displayCalendarYear === 'number' ? displayCalendarYear : currentYear;

        if (designStyle === 'dates') {
            // Start at current month of target year? 
            // Legacy uses `displayCalendarYear` BUT `currentMonth` from system time.
            // So if I view 2025, but it is Feb, I see Feb 2025? Yes.
            // But wait, if I view 2025, implies generating 2025 icons.
            // The preview shows a sample.
            iteratingDate = new Date(targetYear, currentMonth, 1);
        } else {
            // Months style: Start Jan 1 of target year
            iteratingDate = new Date(targetYear, 0, 1);
        }

        const dates: { full: string; year: number; month: number; date: number }[] = [];

        // Loop
        while (true) {
            dates.push({
                full: format(iteratingDate, 'yyyy-MM-dd'),
                year: getYear(iteratingDate),
                month: getMonth(iteratingDate),
                date: getDate(iteratingDate) // Day of month
            });

            // Increment
            if (designStyle === 'dates') {
                iteratingDate = addDays(iteratingDate, 1);
            } else {
                iteratingDate = addMonths(iteratingDate, 1);
            }

            // Check break condition
            // We check the NEW iteratingDate properties
            if (designStyle === 'dates') {
                // Break if we moved to next month
                if (getMonth(iteratingDate) !== currentMonth) break;
            } else {
                // Break if we moved to next year (or wrap around if targetYear is distinct?)
                // Legacy: iteratingYear !== currentYear (moment().year()).
                // Wait, legacy used `currentYear` (const from moment().year()).
                // But initialized loop with `displayCalendarYear`.
                // If displayCalendarYear is 2025, and current is 2022.
                // Loop starts 2025-01-01. Adds months. 
                // Checks if iteratingYear (2025) !== currentYear (2022).
                // Immediate break?
                // That sounds like a bug in legacy or I misunderstood.
                // Legacy: `const currentYear = moment().year();`
                // `if (designStyle === 'months' && iteratingYear !== currentYear)` -> Break.
                // If display year is different from current year, it would render ONE item then break (because iteratingYear is displayYear, not currentYear).
                // Unless displayYear is ignored for preview?
                // Legacy `useDesignPreviews`: `const iterateMoment = moment(displayCalendarYear...`
                // So if I select 2025. iterateMoment is 2025.
                // iteratingYear is 2025.
                // currentYear is 2023.
                // 2025 !== 2023 -> Break.

                // So preview ONLY works if displayYear == currentYear in legacy?
                // Or maybe `currentYear` in legacy loop was meant to be `targetYear`?

                // Let's assume the intent is to show the TARGET year's months.
                // So break if `getYear(iteratingDate) !== targetYear`.
                if (getYear(iteratingDate) !== targetYear) break;
            }
        }

        return dates;

    }, [displayCalendarYear, designStyle, currentMonth, currentYear]);

    return {
        iconDates,
        displayCalendarYear
    };
};

function getDate(date: Date): number {
    return date.getDate();
}
