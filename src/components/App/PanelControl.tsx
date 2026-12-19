import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface PanelControlProps {
    id?: string;
    title?: string;
    label?: React.ReactNode;
    className?: string;
    children: React.ReactNode;
}

export const PanelControl: React.FC<PanelControlProps> = ({
    id,
    title,
    label,
    className,
    children,
}) => {
    return (
        <div className={cn('flex items-center gap-3 py-2', className)} title={title}>
            {label && (
                <label htmlFor={id} className="flex-shrink-0 text-gray-500 w-8 flex justify-center">
                    {label}
                </label>
            )}
            <div className="flex-grow min-w-0">{children}</div>
        </div>
    );
};
