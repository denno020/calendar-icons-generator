// Contract (04 §3.3), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.

import type { Design } from '@/domain/design/types';
import type { Locale } from '@/domain/format/types';

export type GenerateRequest = {
  readonly design: Design;
  readonly year: number;
  readonly includeBlanks: boolean;
  readonly locale: Locale;
};

export type GenerateProgress = {
  readonly phase: 'painting' | 'zipping';
  readonly done: number;
  readonly total: number;
};

export type GenerateResult = {
  readonly blob: Blob;
  /** `<year>.zip` (02 §7). */
  readonly fileName: string;
  /** Milliseconds, for the analytics timings. */
  readonly timings: Readonly<Record<'paint' | 'zip' | 'total', number>>;
};

// generate-pack.ts
/** Paints every icon at 280px and zips them (ADR-007). Rejects with an `AbortError` DOMException when `signal` aborts. */
export type GeneratePack = (
  request: GenerateRequest,
  onProgress: (progress: GenerateProgress) => void,
  signal?: AbortSignal
) => Promise<GenerateResult>;

// download.ts
/** Saves `blob` as `fileName` through an object URL and `<a download>`, then revokes the URL (09 §2). */
export type DownloadBlob = (blob: Blob, fileName: string) => void;
