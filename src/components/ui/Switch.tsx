import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface SwitchProps {
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    label?: string;
    className?: string;
    disabled?: boolean;
}

export const Switch: React.FC<SwitchProps> = ({
    checked,
    onCheckedChange,
    label,
    className,
    disabled
}) => {
    return (
        <label
            className={cn(
                'inline-flex items-center cursor-pointer',
                { 'opacity-50 cursor-not-allowed': disabled },
                className
            )}
        >
            <div className="relative">
                <input
                    type="checkbox"
                    className="sr-only"
                    checked={checked}
                    onChange={(e) => onCheckedChange(e.target.checked)}
                    disabled={disabled}
                />
                <div
                    className={cn("block w-10 h-6 rounded-full transition-colors", {
                        "bg-teal-500": checked,
                        "bg-gray-300": !checked
                    })}
                ></div>
                <div
                    className={cn("dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform", {
                        "translate-x-4": checked,
                        "translate-x-0": !checked
                    })}
                ></div>
            </div>
            {label && <span className="ml-3 text-sm font-medium text-gray-700 select-none">{label}</span>}
        </label>
    );
};
