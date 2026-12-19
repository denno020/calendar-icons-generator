// Contract (04 §3.3), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.

import type { IconSpec } from '@/domain/calendar/types';
import type {
  DateFormat,
  Design,
  DesignStyle,
  HeaderLabelFormat,
  HeaderLabelType,
  HexColor
} from '@/domain/design/types';
import type { DateTextFormatter } from '@/domain/format/types';

/** The part of a 2D context the painter uses, so tests can pass a recording fake and export can pass an OffscreenCanvas context. */
export type Canvas2DLike = Pick<
  CanvasRenderingContext2D,
  | 'clearRect'
  | 'beginPath'
  | 'moveTo'
  | 'lineTo'
  | 'quadraticCurveTo'
  | 'closePath'
  | 'fill'
  | 'stroke'
  | 'fillText'
  | 'fillStyle'
  | 'strokeStyle'
  | 'lineWidth'
  | 'font'
  | 'textAlign'
  | 'textBaseline'
> & { readonly canvas: { readonly width: number; readonly height: number } };

/** What the legacy painter received (02 §3), with the legacy option names and every mapping already applied. */
export type PainterOptions = {
  /** Canvas size in CSS px: the measured preview, 90 for the preview strip, 280 for export. */
  size: number;
  designStyle: DesignStyle;
  headerLabelType: HeaderLabelType;
  backgroundColor: HexColor;
  /** The radius divisor, with 20 mapped to 0 (square corners). */
  borderRadius: number;
  isHeaderActive: boolean;
  headerColor: HexColor;
  /** Factor: 100 / heightPercent, to 2 decimal places (02 §2). */
  headerHeight: number;
  isHeaderLabelActive: boolean;
  headerLabelColor: HexColor;
  headerLabelFormat: HeaderLabelFormat;
  /** Factor: 100 / sizePercent, to 2 decimal places. The default is 5.56 (02 §2). */
  headerLabelFontSize: number;
  headerLabelFont: string;
  dateColor: HexColor;
  dateFormat: DateFormat;
  /** Factor: 100 / sizePercent, to 2 decimal places. */
  dateFontSize: number;
  dateFont: string;
  isOutlineActive: boolean;
  outlineColor: HexColor;
  /** Percent of `size`. 0 when the outline is off (the Q1 fix). */
  outlineWidth: number;
};

// painter-options.ts
export type ToPainterOptions = (design: Design, size: number) => PainterOptions;

// paint-icon.ts
/** Paints one icon (02 §4). Pure over the context: no DOM lookups, no global state. */
export type PaintIcon = (
  ctx: Canvas2DLike,
  spec: IconSpec,
  options: PainterOptions,
  formatter: DateTextFormatter
) => void;
