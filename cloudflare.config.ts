import { defineConfig } from 'cf/config';

// ADR-011. An assets-only Worker: no entrypoint, so every request is served from the client build.
export default defineConfig({
  worker: {
    name: 'calendar-icons-generator',
    compatibilityDate: '2026-12-16',
    observability: { enabled: true },
    assets: {
      // ADR-009: trailing slashes. `/use/index.html` is served at `/use/`, and `/use` redirects there.
      htmlHandling: 'auto-trailing-slash',
      // The prerendered `404.html` (WS4-02) for anything that isn't an asset. Not an SPA fallback.
      notFoundHandling: '404-page'
    }
  }
});
