import { format, getDate, getMonth, getYear } from 'date-fns';
import displayDefaults from '../displayDefaults';

// Define interface for options
export interface CanvasPainterOptions {
    size: number;
    backgroundColor: string;
    isHeaderActive: boolean;
    headerColor: string;
    headerHeight: number;
    headerLabelType?: string;
    isHeaderLabelActive: boolean;
    headerLabelColor: string;
    headerLabelFormat: string;
    headerLabelFontSize: number;
    headerLabelFont: string;
    dateColor: string;
    dateFormat: string;
    dateFontSize: number;
    dateFont: string;
    isOutlineActive: boolean;
    outlineColor: string;
    outlineWidth: number;
    borderRadius: number;
    includeEmptyDays?: boolean;
    displayCalendarYear?: number;
    designStyle?: string;
    skipDate?: boolean;
    isBlankDate?: boolean;
}

export default class CanvasPainter {
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    date: Date;
    options: CanvasPainterOptions;
    canvasSize: number;

    constructor(
        canvas: HTMLCanvasElement,
        date: Date,
        options: Partial<CanvasPainterOptions> = displayDefaults
    ) {
        this.canvas = canvas;
        this.canvasSize = options.size || 100;
        const ctx = this.canvas.getContext('2d');
        if (!ctx) throw new Error('Could not get canvas context');
        this.ctx = ctx;
        this.date = date;

        // Merge defaults
        this.options = { ...displayDefaults, ...options } as CanvasPainterOptions;

        // Outline width calculation
        // this.options.outlineWidth is percent in legacy? 
        // Legacy: this.options.outlineWidth = this.options.size * (this.options.outlineWidth / 100);
        // My new state stores scalar (e.g. 0-10 or 0.5-5). Legacy slider was 0.5-5. Default 1?
        // Let's assume the value in store is ALREADY appropriate or needs scaling?
        // Store slice: outlineWidth number. Slider 0.5 - 10.
        // Legacy calculation: percent.
        // Let's stick to legacy logic: treats it as % of size.
        // But wait, if slider value is 1, and size 100, width is 1px.
        // If user changes size to 1000, width becomes 10px. This makes sense for scaling.

        // However in my new store I might have changed it? 
        // Outline slice: default 1.
        // Let's treat it as % for consistency with legacy resizing logic.
        const calculatedOutlineWidth = this.options.size * (this.options.outlineWidth / 100);

        // Adjust size for outline (centered stroke)
        // Legacy: size = size - (active ? width : 0)
        // This reduces the drawing area so outline sits outside/on-border without clipping?
        // Or rather, legacy reduces canvasSize logic variable, not actual canvas width.
        this.canvasSize = this.options.size - (this.options.isOutlineActive ? calculatedOutlineWidth : 0);

        // Store the calculated width back to options for drawing usage
        this.options.outlineWidth = calculatedOutlineWidth;
    }

    clearCanvas() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    roundRectangle(options: {
        x: number;
        y: number;
        width: number;
        height: number;
        radius?: number | { tl: number; tr: number; br: number; bl: number };
        fill?: boolean;
        stroke?: boolean;
    }) {
        const { x, y, width, height, fill = false, stroke = true } = options;
        let { radius = 5 } = options;

        let r = { tl: 0, tr: 0, br: 0, bl: 0 };
        if (typeof radius === 'number') {
            r = { tl: radius, tr: radius, br: radius, bl: radius };
        } else if (radius) {
            // @ts-ignore
            r = { ...r, ...radius };
        }

        this.ctx.beginPath();
        this.ctx.moveTo(x + r.tl, y);
        this.ctx.lineTo(x + width - r.tr, y);
        this.ctx.quadraticCurveTo(x + width, y, x + width, y + r.tr);
        this.ctx.lineTo(x + width, y + height - r.br);
        this.ctx.quadraticCurveTo(x + width, y + height, x + width - r.br, y + height);
        this.ctx.lineTo(x + r.bl, y + height);
        this.ctx.quadraticCurveTo(x, y + height, x, y + height - r.bl);
        this.ctx.lineTo(x, y + r.tl);
        this.ctx.quadraticCurveTo(x, y, x + r.tl, y);
        this.ctx.closePath();

        if (fill) this.ctx.fill();
        if (stroke) this.ctx.stroke();
    }

    drawBackground() {
        this.ctx.fillStyle = this.options.backgroundColor;
        this.roundRectangle({
            x: this.options.outlineWidth / 2,
            y: this.options.outlineWidth / 2,
            width: this.canvasSize,
            height: this.canvasSize,
            radius: this.options.borderRadius
                ? (this.options.borderRadius * (this.canvasSize / 100))
                : 0,
            fill: true,
            stroke: false
        });
    }

    drawHeader() {
        this.ctx.fillStyle = this.options.headerColor;
        // Header height factor. 4 means 1/4.
        const headerH = this.canvasSize / this.options.headerHeight;
        // Radius logic again.
        const r = this.options.borderRadius ? (this.options.borderRadius * (this.canvasSize / 100)) : 0;

        this.roundRectangle({
            x: this.options.outlineWidth / 2,
            y: this.options.outlineWidth / 2,
            width: this.canvasSize,
            height: headerH,
            radius: {
                tr: r,
                tl: r,
                br: 0,
                bl: 0
            },
            fill: true,
            stroke: false
        });
    }

    drawHeaderLabel() {
        let fmt = '';
        // Format mapping for date-fns
        switch (this.options.headerLabelFormat) {
            case 'full':
                // Legacy logic: if design=dates & labelType=days -> 'dddd' (full day name) else 'MMMM' (full month)
                fmt =
                    this.options.designStyle === 'dates' &&
                        this.options.headerLabelType === 'days'
                        ? 'EEEE' // date-fns Full Day (Tuesday)
                        : 'MMMM'; // Full Month (January)
                break;
            case 'mid':
                fmt =
                    this.options.designStyle === 'dates' &&
                        this.options.headerLabelType === 'days'
                        ? 'EEE' // Short Day (Tue)
                        : 'MMM'; // Short Month (Jan)
                break;
            case 'minimal':
                fmt = 'cccccc'; // date-fns 2-letter day (Mo, Tu)
                break;
            default:
                fmt = 'EEEE';
        }

        // TODO: Locale support
        const headerLabel = format(this.date, fmt);

        this.ctx.fillStyle = this.options.headerLabelColor;
        this.ctx.font = `${this.canvasSize / this.options.headerLabelFontSize}px ${this.options.headerLabelFont
            }`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        const x = this.canvasSize / 2;

        const headerSize = this.canvasSize / this.options.headerHeight;
        // Center it in the visible header area (excluding top outline?)
        // Legacy: headerHeightExcludingOutline = headerSize - outlineWidth 
        // y = headerHeightExcludingOutline / 2 + outlineWidth
        // Seems correct if outline is stroked inside/centered on edge.
        // If outlineWidth is 0, y = headerSize/2.
        const headerHeightExcludingOutline = headerSize - this.options.outlineWidth;
        const y = headerHeightExcludingOutline / 2 + this.options.outlineWidth;

        this.ctx.fillText(headerLabel, x + (this.options.outlineWidth / 2), y); // Shift x by outline/2? 
        // Legacy didn't shift x. x = canvasSize / 2.
        // But canvasSize itself was reduced by outlineWidth.
        // So 0 is left edge of inner area.
        // So x should be canvasSize/2 + outlineWidth/2.
        this.ctx.fillText(headerLabel, x + this.options.outlineWidth / 2, y);
    }

    drawDate() {
        if (this.options.skipDate) {
            return;
        }

        let fmt = '';
        switch (this.options.dateFormat) {
            case 'full':
                fmt = this.options.designStyle === 'dates' ? 'dd' : 'MM';
                break;
            case 'minimal':
                fmt = this.options.designStyle === 'dates' ? 'd' : 'M';
                break;
            case 'ordinal':
                fmt = this.options.designStyle === 'dates' ? 'do' : 'Mo'; // date-fns ordinal
                break;
            default:
                fmt = 'dd';
        }

        const dayDate = format(this.date, fmt);
        this.ctx.fillStyle = this.options.dateColor;
        this.ctx.font = `${this.canvasSize / this.options.dateFontSize}px ${this.options.dateFont
            }`;
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';

        const headerHeight =
            !this.options.isHeaderLabelActive && !this.options.isHeaderActive
                ? 0
                : this.canvasSize / this.options.headerHeight;

        const availableHeight = this.canvasSize - headerHeight;
        this.ctx.fillText(
            dayDate,
            (this.canvasSize / 2) + (this.options.outlineWidth / 2),
            headerHeight + availableHeight / 2 + (this.options.outlineWidth / 2)
        );
    }

    drawOutline() {
        this.ctx.strokeStyle = this.options.outlineColor;
        this.ctx.lineWidth = this.options.outlineWidth;

        this.roundRectangle({
            x: this.options.outlineWidth / 2,
            y: this.options.outlineWidth / 2,
            width: this.canvasSize,
            height: this.canvasSize,
            radius: this.options.borderRadius
                ? (this.options.borderRadius * (this.canvasSize / 100))
                : 0,
            fill: false,
            stroke: true
        });
    }

    paint() {
        this.clearCanvas();
        this.drawBackground();

        if (this.options.isHeaderActive) {
            this.drawHeader();
        }

        if (this.options.isHeaderLabelActive) {
            this.drawHeaderLabel();
        }

        this.drawDate();

        if (this.options.isOutlineActive) {
            this.drawOutline();
        }

        return this.canvas;
    }

    static GenerateIcons(options: CanvasPainterOptions) {
        const start = new Date(options.displayCalendarYear as number, 0, 1);
        const end = new Date(options.displayCalendarYear as number, 11, 31);

        // Iterating date
        let current = start;

        const canvases: { canvas: HTMLCanvasElement; date: string; isBlankDate?: boolean }[] = [];

        // Loop through every day of the year
        // while current <= end
        while (current <= end) {
            const canvas = document.createElement('canvas'); // in memory
            canvas.width = options.size;
            canvas.height = options.size;

            new CanvasPainter(canvas, current, options).paint();

            canvases.push({
                canvas,
                date: format(current, 'yyyy-MM-dd')
            });

            // Increment
            if (options.designStyle === 'dates') {
                // Add 1 day
                current = new Date(current.setDate(current.getDate() + 1));
            } else {
                // Add 1 month
                current = new Date(current.setMonth(current.getMonth() + 1));
            }
        }

        let blankCanvases: { canvas: HTMLCanvasElement; date: string; isBlankDate?: boolean }[] = [];
        if (options.includeEmptyDays) {
            if (options.designStyle === 'months' || options.headerLabelType === 'months') {
                blankCanvases = CanvasPainter.GenerateBlankMonths({
                    ...options,
                    skipDate: true
                });
            } else {
                blankCanvases = CanvasPainter.GenerateBlankDaysOfWeek({
                    ...options,
                    skipDate: true
                });
            }
        }

        return [...canvases, ...blankCanvases];
    }

    static GenerateBlankDaysOfWeek(options: CanvasPainterOptions) {
        // Generate for one week (Sunday to Saturday) to cover all day names
        // Using a known week, e.g. Feb 3 2019 (Sun) ot Feb 9 2019 (Sat)
        let current = new Date(2019, 1, 3); // Month is 0-indexed. Feb is 1.
        const end = new Date(2019, 1, 9);

        const canvases: { canvas: HTMLCanvasElement; date: string; isBlankDate?: boolean }[] = [];

        while (current <= end) {
            const canvas = document.createElement('canvas');
            canvas.width = options.size;
            canvas.height = options.size;

            const opts = { ...options, isBlankDate: true };
            new CanvasPainter(canvas, current, opts).paint();

            canvases.push({
                canvas,
                date: format(current, 'yyyy-MM-dd'),
                isBlankDate: true
            });

            current = new Date(current.setDate(current.getDate() + 1));
        }

        return canvases;
    }

    static GenerateBlankMonths(options: CanvasPainterOptions) {
        // Generate for one year
        let current = new Date(2019, 0, 1);
        const end = new Date(2019, 11, 1);

        const canvases: { canvas: HTMLCanvasElement; date: string; isBlankDate?: boolean }[] = [];

        while (current <= end) {
            const canvas = document.createElement('canvas');
            canvas.width = options.size;
            canvas.height = options.size;

            const opts = { ...options, isBlankDate: true };
            new CanvasPainter(canvas, current, opts).paint();

            canvases.push({
                canvas,
                date: format(current, 'yyyy-MM-dd'),
                isBlankDate: true
            });

            current = new Date(current.setMonth(current.getMonth() + 1));
        }

        return canvases;
    }
}
