import React from 'react';
import { useAppStore } from '../../store/useAppStore';
import { FaPlusCircle, FaMinusCircle } from 'react-icons/fa';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';

export const DisplayCalendarYear = () => {
    const { displayCalendarYear, setDisplayCalendarYear } = useAppStore((state) => ({
        displayCalendarYear: state.displayCalendarYear,
        setDisplayCalendarYear: state.setDisplayCalendarYear
    }));

    function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
        // If empty string, we might need to handle it or allow it temporarily
        // Store expects number.
        // If empty, pass 0 or current year?
        // Legacy logic allowed empty string in state but parsedInt?
        // Let's allow simple number input.
        const val = parseInt(e.target.value, 10);
        if (!isNaN(val)) {
            setDisplayCalendarYear(val);
        }
    }

    function handleChangeYear(delta: number) {
        // displayCalendarYear might be undefined or whatever if we are not careful
        // Ensure it's a number
        const current = typeof displayCalendarYear === 'number' ? displayCalendarYear : new Date().getFullYear();
        setDisplayCalendarYear(current + delta);
    }

    return (
        <div className="flex items-center gap-2" title="Select year to generate icons for">
            <Button
                variant="ghost"
                onClick={() => handleChangeYear(-1)}
                className="text-gray-500 hover:text-gray-700"
            >
                <FaMinusCircle size={20} />
            </Button>
            <Input
                id="calendar-year"
                className="w-24 text-center font-mono text-lg"
                type="number"
                pattern="[0-9]{4}"
                value={displayCalendarYear}
                onChange={handleChange}
            />
            <Button
                variant="ghost"
                onClick={() => handleChangeYear(1)}
                className="text-gray-500 hover:text-gray-700"
            >
                <FaPlusCircle size={20} />
            </Button>
        </div>
    );
};
