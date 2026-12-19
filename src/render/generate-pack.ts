import { iconSetFor } from '@/domain/calendar/icon-sets';
import type { GeneratePack } from '@/render/types';
import { yieldToMain } from '@/utils/yield-to-main';

// STUB(WS1): reports progress over the real icon set but paints nothing and returns an empty zip. WS1-11 paints each
// icon, zips them with client-zip and records the timings (ADR-007).
export const generatePack: GeneratePack = async (request, onProgress, signal) => {
  const started = performance.now();
  const specs = iconSetFor({
    style: request.design.style,
    labelType: request.design.headerLabel.type,
    year: request.year,
    includeBlanks: request.includeBlanks
  });
  for (let done = 1; done <= specs.length; done += 1) {
    signal?.throwIfAborted();
    onProgress({ phase: 'painting', done, total: specs.length });
    if (done % 16 === 0) await yieldToMain();
  }
  onProgress({ phase: 'zipping', done: specs.length, total: specs.length });
  const total = performance.now() - started;
  return {
    blob: new Blob([], { type: 'application/zip' }),
    fileName: `${request.year}.zip`,
    timings: { paint: total, zip: 0, total }
  };
};
