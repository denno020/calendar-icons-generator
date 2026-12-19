// WS0-12: the Phase-0 stubs compile and run together, so every stream can build against them (G0).
// The streams replace the stubs; this file only checks the seams, so it keeps passing as they do.

import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { iconSetFor, previewSetFor } from '@/domain/calendar/icon-sets';
import { decodeDesign, encodeDesign } from '@/domain/design/codec';
import { DEFAULT_DESIGN } from '@/domain/design/defaults';
import { createFormatter } from '@/domain/format/formatter';
import { normalizeLocale } from '@/domain/format/locale';
import { createMemoryAnalytics } from '@/platform/analytics/memory-analytics';
import { createMemoryClipboard } from '@/platform/clipboard/memory-clipboard';
import { createMemoryStorage } from '@/platform/storage/memory-storage';
import { generatePack } from '@/render/generate-pack';
import { paintIcon } from '@/render/painter/paint-icon';
import { toPainterOptions } from '@/render/painter/painter-options';
import type { GenerateProgress } from '@/render/types';
import { useDesignStore } from '@/store/design/useDesignStore';
import { selectAvailableFonts } from '@/store/fonts/selectors';
import { useFontsStore } from '@/store/fonts/useFontsStore';
import {
  provideGenerationRuntime,
  useGenerationStore
} from '@/store/generation/useGenerationStore';

const en = normalizeLocale('en');

describe('Phase-0 stubs', () => {
  beforeEach(() => {
    useDesignStore.getState().reset();
  });

  it('decodes any URL to the default design', () => {
    const { design, warnings } = decodeDesign(new URLSearchParams('dateFormat=weird'));
    expect(design).toEqual(DEFAULT_DESIGN);
    expect(warnings).toEqual([]);
    expect(encodeDesign(design).get('v')).toBe('2');
  });

  it('paints the default design onto a real canvas', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 90;
    canvas.height = 90;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no 2d context');
    const spec = { kind: 'date', date: { year: 2026, month: 1, day: 5 } } as const;
    paintIcon(ctx, spec, toPainterOptions(DEFAULT_DESIGN, 90), createFormatter(en));
    expect([...ctx.getImageData(1, 1, 1, 1).data]).toEqual([204, 204, 204, 255]);
  });

  it('formats English text', () => {
    const fmt = createFormatter(en);
    const monday = { year: 2026, month: 1, day: 5 };
    expect(fmt.headerLabel(monday, DEFAULT_DESIGN)).toBe('Monday');
    expect(fmt.dateText(monday, 'dates', 'ordinal')).toBe('5th');
    expect(fmt.monthFolder(monday)).toBe('01 January');
  });

  it('lists the icon sets', () => {
    const base = { labelType: 'days', includeBlanks: false } as const;
    expect(iconSetFor({ ...base, style: 'dates', year: 2028 })).toHaveLength(366);
    expect(iconSetFor({ ...base, style: 'months', year: 2026 })).toHaveLength(12);
    const today = { year: 2026, month: 2, day: 10 };
    expect(previewSetFor({ style: 'dates', year: 2027, today })).toHaveLength(28);
  });

  it('updates one design part and keeps the others', () => {
    const before = useDesignStore.getState().design;
    useDesignStore.getState().setPart('date', { format: 'ordinal' });
    const after = useDesignStore.getState().design;
    expect(after.date).toEqual({ ...DEFAULT_DESIGN.date, format: 'ordinal' });
    expect(after.header).toBe(before.header);
  });

  it('adds custom fonts newest first', () => {
    const fonts = useFontsStore.getState();
    expect(fonts.addCustomFont('  ')).toEqual({ ok: false, reason: 'empty' });
    fonts.addCustomFont('Georgia');
    fonts.addCustomFont('Arial');
    expect(selectAvailableFonts(useFontsStore.getState())).toEqual(['Arial', 'Georgia']);
    expect(useFontsStore.getState().addCustomFont('Arial')).toEqual({
      ok: false,
      reason: 'duplicate'
    });
  });

  it('generates through the provided runtime', async () => {
    const progress: GenerateProgress[] = [];
    const saved: string[] = [];
    provideGenerationRuntime({
      generatePack: (request, onProgress, signal) =>
        generatePack(
          request,
          (p) => {
            progress.push(p);
            onProgress(p);
          },
          signal
        ),
      downloadBlob: (_, fileName) => saved.push(fileName)
    });
    useGenerationStore.getState().setYear(2026);
    await useGenerationStore.getState().start();
    expect(useGenerationStore.getState().status).toBe('success');
    expect(progress.at(-1)).toEqual({ phase: 'zipping', done: 365, total: 365 });
    expect(saved).toEqual(['2026.zip']);
  });

  it('provides in-memory adapters', async () => {
    const storage = createMemoryStorage({ isDarkMode: 'true' });
    storage.remove('isDarkMode');
    expect(storage.get('isDarkMode')).toBeNull();

    const clipboard = createMemoryClipboard();
    await clipboard.writeText('https://calendariconsgenerator.app/use/?v=2');
    expect(clipboard.texts).toHaveLength(1);
    await expect(createMemoryClipboard({ fail: true }).writeText('x')).rejects.toThrow();

    const analytics = createMemoryAnalytics();
    analytics.track('visit_community', { source: 'landing' });
    expect(analytics.events).toEqual([{ name: 'visit_community', params: { source: 'landing' } }]);
  });
});
