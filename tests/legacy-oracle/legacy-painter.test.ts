// WS0-14: the legacy oracle runs in Vitest browser mode (Chromium). WS1-07 builds the parity suite on top of it
// (oracle.ts, legacy-options.js, the 07 §3 matrix); this file only proves the oracle loads, paints and stays verbatim.

import moment from 'moment/min/moment-with-locales.min';
import { describe, expect, it } from 'vite-plus/test';
import CanvasPainter, { type LegacyPainterOptions } from './CanvasPainter.legacy.js';
import painterSource from './CanvasPainter.legacy.js?raw';

/** SHA-256 of legacy `src/utilities/CanvasPainter.js` at v1.2.1 (legacy commit a0fd065, branch `dev`). */
const LEGACY_PAINTER_SHA256 = 'e5b8ec23997ab09d430704fcbc4cd4907b13000a44deefe003a8d1b197425f9f';
const LEGACY_IMPORT = "import displayDefaults from '../displayDefaults';";
const ORACLE_IMPORT = "import displayDefaults from './displayDefaults.legacy.js';";

/**
 * The default design as legacy DateIcon hands it to the painter (02 §2–§3): the percentages already turned into
 * factors (`parseFloat((100 / p).toFixed(2))`, so the label is 5.56, not displayDefaults' 5.5) and radius 15 kept.
 */
const defaultOptions = (size: number): LegacyPainterOptions => ({
  size,
  designStyle: 'dates',
  backgroundColor: '#FFFFFF',
  isHeaderActive: true,
  headerColor: '#000000',
  headerHeight: 4,
  headerLabelType: 'days',
  isHeaderLabelActive: true,
  headerLabelColor: '#FFFFFF',
  headerLabelFormat: 'full',
  headerLabelFontSize: 5.56,
  headerLabelFont: 'sans-serif',
  dateColor: '#000000',
  dateFormat: 'full',
  dateFontSize: 2,
  dateFont: 'sans-serif',
  isOutlineActive: true,
  outlineColor: '#000000',
  outlineWidth: 0.5,
  borderRadius: 15
});

const renderLegacy = (date: string, size: number): ImageData => {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  new CanvasPainter(canvas, moment(date), defaultOptions(size)).paint();
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no 2d context');
  return ctx.getImageData(0, 0, size, size);
};

const pixel = (image: ImageData, x: number, y: number): number[] => {
  const i = (y * image.width + x) * 4;
  return [...image.data.slice(i, i + 4)];
};

describe('legacy oracle', () => {
  it('is the verbatim legacy painter, apart from its displayDefaults import', async () => {
    expect(painterSource.split('\n')[1]).toBe(ORACLE_IMPORT);
    const original = new TextEncoder().encode(painterSource.replace(ORACLE_IMPORT, LEGACY_IMPORT));
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', original));
    const hex = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
    expect(hex).toBe(LEGACY_PAINTER_SHA256);
  });

  it('renders the default design at the export size', () => {
    const image = renderLegacy('2026-01-05', 280);
    expect(pixel(image, 0, 0)[3]).toBe(0); // outside the rounded corner
    expect(pixel(image, 20, 60)).toEqual([0, 0, 0, 255]); // header band
    expect(pixel(image, 20, 200)).toEqual([255, 255, 255, 255]); // background
    expect(pixel(image, 140, 1)).toEqual([0, 0, 0, 255]); // outline, 1.4px centred on 0.7
  });

  it('renders the same pixels every time', () => {
    expect(renderLegacy('2026-01-05', 280).data).toEqual(renderLegacy('2026-01-05', 280).data);
    expect(renderLegacy('2026-01-05', 280).data).not.toEqual(renderLegacy('2026-01-06', 280).data);
  });
});
