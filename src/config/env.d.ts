// Build-time values. Set the VITE_* ones in `.env.local` or the CI environment (see `.env.example`); every one is
// optional, and the code that reads it does nothing when it's unset.

interface ImportMetaEnv {
  /** The existing GA4 property's `G-` measurement ID (ADR-010, OQ-3). Unset: analytics go to the console or nowhere. */
  readonly VITE_GA4_ID?: string;
  /** Sentry DSN (OQ-7). Unset: errors are logged, not reported. */
  readonly VITE_SENTRY_DSN?: string;
}

/** `version` from package.json, injected by `define` in vite.config.ts. */
declare const __APP_VERSION__: string;
