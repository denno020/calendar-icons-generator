import type { ErrorReporter } from '@/platform/errors/types';

export type MemoryErrorReporter = ErrorReporter & {
  readonly captured: readonly {
    readonly error: unknown;
    readonly context: Readonly<Record<string, unknown>> | undefined;
  }[];
};

/** An `ErrorReporter` that records every capture, for tests. */
export const createMemoryErrorReporter = (): MemoryErrorReporter => {
  const captured: { error: unknown; context: Readonly<Record<string, unknown>> | undefined }[] = [];
  return {
    captured,
    capture: (error, context) => {
      captured.push({ error, context });
    }
  };
};
