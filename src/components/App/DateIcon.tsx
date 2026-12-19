import React, { useEffect, useRef } from 'react';
import CanvasPainter, { type CanvasPainterOptions } from '../../utilities/CanvasPainter';
import { useAppStore } from '../../store/useAppStore';
import { useShallow } from 'zustand/react/shallow';

export const DATE_ICON_PADDING = 5;

interface DateIconProps {
    year: number;
    month: number;
    day: number;
    size: number;
    onUpdate?: (canvas: HTMLCanvasElement) => void;
}

export const DateIcon: React.FC<DateIconProps> = ({
    year,
    month,
    day,
    size,
    onUpdate
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    // Subscribe to all relevant store changes
    const storeState = useAppStore(useShallow((state) => ({
        isHeaderActive: state.isHeaderActive,
        headerColor: state.headerColor,
        headerHeightFactor: state.headerHeightFactor,
        headerLabelType: state.headerLabelType,
        dateColor: state.dateColor,
        dateFormat: state.dateFormat,
        dateFont: state.dateFont,
        dateFontSizeFactor: state.dateFontSizeFactor,
        backgroundColor: state.backgroundColor,
        headerLabelFormat: state.headerLabelFormat,
        headerLabelFont: state.headerLabelFont,
        isHeaderLabelActive: state.isHeaderLabelActive,
        headerLabelColor: state.headerLabelColor,
        headerLabelFontSizeFactor: state.headerLabelFontSizeFactor,
        isOutlineActive: state.isOutlineActive,
        outlineColor: state.outlineColor,
        borderRadius: state.borderRadius,
        outlineWidth: state.outlineWidth,
        designStyle: state.designStyle
    })));

    useEffect(() => {
        if (!canvasRef.current) return;

        const date = new Date(year, month, day);

        // Filter out if date is invalid or mismatch?
        // date-fns/js date: new Date(2023, 1, 30) -> March 2.
        if (date.getMonth() !== month) {
            return;
        }

        const options: Partial<CanvasPainterOptions> = {
            designStyle: storeState.designStyle,
            size,
            backgroundColor: storeState.backgroundColor,
            isHeaderActive: storeState.isHeaderActive,
            headerColor: storeState.headerColor,
            headerHeight: storeState.headerHeightFactor,
            headerLabelType: storeState.headerLabelType,
            isHeaderLabelActive: storeState.isHeaderLabelActive,
            headerLabelColor: storeState.headerLabelColor,
            headerLabelFormat: storeState.headerLabelFormat,
            headerLabelFontSize: storeState.headerLabelFontSizeFactor,
            headerLabelFont: storeState.headerLabelFont,
            dateColor: storeState.dateColor,
            dateFormat: storeState.dateFormat,
            dateFontSize: storeState.dateFontSizeFactor,
            dateFont: storeState.dateFont,
            isOutlineActive: storeState.isOutlineActive,
            outlineColor: storeState.outlineColor,
            outlineWidth: storeState.outlineWidth,
            borderRadius: storeState.borderRadius
        };

        new CanvasPainter(canvasRef.current, date, options).paint();

        if (onUpdate) {
            onUpdate(canvasRef.current);
        }

    }, [storeState, year, month, day, size, onUpdate]);

    return (
        <div className="inline-block p-[5px]" style={{ width: size + (DATE_ICON_PADDING * 2) }}>
            <canvas
                ref={canvasRef}
                width={size}
                height={size}
                data-year={year}
            ></canvas>
        </div>
    );
};
