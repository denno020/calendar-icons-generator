import React from 'react';
import ReactSlider from 'react-slider';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface SliderProps {
    value: number;
    onChange: (value: number) => void;
    min?: number;
    max?: number;
    step?: number;
    className?: string;
    disabled?: boolean;
}

export const Slider: React.FC<SliderProps> = ({
    className,
    value,
    onChange,
    min = 0,
    max = 100,
    step = 1,
    disabled = false,
}) => {
    return (
        <ReactSlider
            className={cn('h-6 w-full flex items-center', className, {
                'opacity-50 pointer-events-none': disabled,
            })}
            thumbClassName="h-5 w-5 bg-teal-500 rounded-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 shadow-sm"
            trackClassName="h-1.5 bg-gray-200 rounded-full"
            value={value}
            onChange={onChange}
            min={min}
            max={max}
            step={step}
            renderTrack={(props, state) => {
                // Custom rendering to highlight the active part of the track
                const { key, ...restProps } = props;
                const isFirst = state.index === 0;
                return (
                    <div
                        key={key}
                        {...restProps}
                        className={cn('h-1.5 rounded-full', {
                            'bg-teal-500': isFirst,
                            'bg-gray-200': !isFirst
                        })}
                    />
                );
            }}
        />
    );
};
