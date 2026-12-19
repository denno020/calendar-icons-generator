import React from 'react';
import { DateIcon } from '../DateIcon';
import { useDesignPreviews } from './talons/useDesignPreviews';

const iconSize = 90;

export const DesignPreviews = () => {
    const { iconDates } = useDesignPreviews();

    return (
        <div className="flex flex-wrap gap-2 justify-center p-4">
            {iconDates.map((iconDate) => (
                <DateIcon
                    key={iconDate.full}
                    year={iconDate.year}
                    month={iconDate.month}
                    day={iconDate.date}
                    size={iconSize}
                />
            ))}
        </div>
    );
};
