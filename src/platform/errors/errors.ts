import type { ErrorReporter } from '@/platform/errors/types';

// STUB(WS2): logs to the console. WS2-12 buffers early errors and lazy-loads Sentry when VITE_SENTRY_DSN is set (OQ-7).
export const errorReporter: ErrorReporter = {
  capture: (error, context) => {
    console.error(error, context);
  }
};
