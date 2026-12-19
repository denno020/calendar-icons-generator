// App-wide constants and build-time settings. Read them from here, never from import.meta.env directly.

/** `package.json` `version`, shown in the designer footer ("Version 1.2.1", 02 §11). */
export const APP_VERSION: string = __APP_VERSION__;

/** The production origin, for canonical URLs, the sitemap and OG tags (ADR-009). No trailing slash. */
export const SITE_ORIGIN = 'https://calendariconsgenerator.app';

/** GA4 measurement ID (`G-…`), or `undefined` when it isn't configured (ADR-010). */
export const GA4_ID: string | undefined = import.meta.env.VITE_GA4_ID || undefined;

/** Sentry DSN, or `undefined` when error reporting isn't configured (OQ-7). */
export const SENTRY_DSN: string | undefined = import.meta.env.VITE_SENTRY_DSN || undefined;

/** The legacy AdSense publisher and slots (02 §13). Public values, also in `public/ads.txt`. */
export const ADSENSE_CLIENT = 'ca-pub-8235545116983936';
export const ADSENSE_SLOTS = {
  /** Landing, 728×90. */
  landing: '8373853191',
  /** Designer, below the canvas, 728×90. */
  canvas: '3322927447',
  /** Designer, bottom of the sidebar, 380×120. */
  sidebar: '4621576299'
} as const;

/** Support address in the designer footer (02 §11). */
export const SUPPORT_EMAIL = 'calendariconsgenerator@gmail.com';
