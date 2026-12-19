import React, { useCallback, useState } from 'react';
import { DateIcon } from '../DateIcon';
import canvasToFavicon from '../../../lib/canvas-to-favicon';

const START_SIZE = 400;
const DATE_ICON_PADDING = 20;

export const Design = () => {
    const [canvasSize, setCanvasSize] = useState(START_SIZE);

    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const day = today.getDate();

    const measuredRef = useCallback((node: HTMLDivElement | null) => {
        if (!node) return;

        const updateSize = () => {
            const width = node.getBoundingClientRect().width;
            const size = width - (DATE_ICON_PADDING * 2);
            setCanvasSize(Math.max(100, size));
        };

        updateSize();
        window.addEventListener('resize', updateSize);
        return () => window.removeEventListener('resize', updateSize);
    }, []);

    const handleUpdate = useCallback((canvas: HTMLCanvasElement) => {
        if (document) {
            canvasToFavicon(canvas, document);
        }
    }, []);

    return (
        <div className="flex flex-col items-center w-full">
            <div className="w-full max-w-md aspect-square p-4 flex items-center justify-center bg-gray-50 rounded-lg shadow-inner border border-gray-200" ref={measuredRef}>
                {canvasSize > 0 && (
                    <DateIcon
                        year={year}
                        month={month}
                        day={day}
                        size={canvasSize}
                        onUpdate={handleUpdate}
                    />
                )}
            </div>

            <div className="mt-8 w-full h-24 bg-gray-100 flex items-center justify-center border border-gray-300 rounded text-gray-400 text-sm">
                AdSense Placeholder
            </div>
        </div>
    );
};
