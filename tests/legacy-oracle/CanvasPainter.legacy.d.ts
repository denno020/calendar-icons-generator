// Hand-written types for CanvasPainter.legacy.js, the frozen legacy painter (07 §2). The JS file is a byte-for-byte copy
// of legacy src/utilities/CanvasPainter.js with only its displayDefaults import path changed: never edit it.

import type { Moment } from 'moment';

/**
 * What legacy DateIcon and useGenerate pass (02 §3): the legacy option names, with factors rather than percentages.
 * Values from a URL arrive as strings in legacy, so the painter's own coercion applies; keep them loose.
 */
export type LegacyPainterOptions = { readonly size: number } & Readonly<Record<string, unknown>>;

export type LegacyIcon = {
  readonly canvas: HTMLCanvasElement;
  readonly date: string;
  readonly isBlankDate?: true;
};

export default class CanvasPainter {
  constructor(canvas: HTMLCanvasElement, dateMoment: Moment, options?: LegacyPainterOptions);
  paint(): HTMLCanvasElement;
  static GenerateIcons(options: LegacyPainterOptions): LegacyIcon[];
}
