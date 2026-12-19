// Contract (04 §3.4), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.

import type { DownloadBlob, GeneratePack, GenerateProgress } from '@/render/types';

export type GenerationState = {
  /** Integer 1000–9999 (Q13). Defaults to the current year. */
  year: number;
  includeBlanks: boolean;
  status: 'idle' | 'generating' | 'success' | 'error';
  progress: GenerateProgress | null;
  error: string | null;
  setYear: (year: number) => void;
  setIncludeBlanks: (includeBlanks: boolean) => void;
  /** Generates the pack for the current design and locale, downloads it and sends the analytics. */
  start: () => Promise<void>;
  cancel: () => void;
  /** Closes the success or error state: back to `idle`. */
  acknowledge: () => void;
};

/**
 * What `start` needs from render/. store/ must not import render/ (04 §2), so the designer bootstrap passes these in
 * once, before the first render, with `provideGenerationRuntime` from `@/store/generation/useGenerationStore`.
 * Store tests pass fakes.
 */
export type GenerationRuntime = {
  readonly generatePack: GeneratePack;
  readonly downloadBlob: DownloadBlob;
};

export type ProvideGenerationRuntime = (runtime: GenerationRuntime) => void;
