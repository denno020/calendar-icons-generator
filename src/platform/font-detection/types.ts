// Contract (04 §3.5), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.

export type DetectAllOptions = {
  readonly signal?: AbortSignal | undefined;
  /** Candidates measured between yields (about 100, WS2-07). */
  readonly chunkSize?: number | undefined;
};

/** Is a font installed? Measured against the generic families, as legacy `detect-font` does (02 §10). */
export type FontDetector = {
  isInstalled(font: string): boolean;
  /** The installed subset of `candidates`, in candidate order. Chunked, yields between chunks, honours `signal`. */
  detectAll(candidates: readonly string[], options?: DetectAllOptions): Promise<string[]>;
};
