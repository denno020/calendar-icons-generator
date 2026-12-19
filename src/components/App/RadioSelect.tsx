import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface Option {
    id: string;
    label: string;
    value: string;
}

interface RadioSelectProps {
    name: string;
    options: Option[];
    value: string;
    onChange: (value: string) => void;
}

export const RadioSelect: React.FC<RadioSelectProps> = ({
    name,
    options,
    value,
    onChange,
}) => {
    return (
        <div className="flex flex-wrap gap-2">
            {options.map((option) => {
                const isSelected = option.value === value;
                return (
                    <label
                        key={option.id}
                        className={cn(
                            'cursor-pointer px-3 py-1.5 rounded-md text-sm font-medium transition-all border select-none',
                            {
                                'bg-teal-500 text-white border-teal-500 shadow-sm': isSelected,
                                'bg-white text-gray-700 border-gray-300 hover:bg-gray-50':
                                    !isSelected,
                            }
                        )}
                    >
                        <input
                            type="radio"
                            name={name}
                            value={option.value}
                            checked={isSelected}
                            onChange={() => onChange(option.value)}
                            className="sr-only"
                        />
                        {option.label}
                    </label>
                );
            })}
        </div>
    );
};
