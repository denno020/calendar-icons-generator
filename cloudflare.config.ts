import { defineConfig } from 'cf/config';

// ADR-011 (keys confirmed by the WS0-09 spike against cf 1.2.0). An assets-only Worker: no entrypoint, so every
// request is served from the client build, which the Cloudflare Vite plugin writes to the Build Output directory
// (scripts/build-output.ts). There's no directory key: the build tool decides what the assets are.
export default defineConfig({
  worker: {
    name: 'calendar-icons-generator',
    compatibilityDate: '2026-12-16',
    observability: { enabled: true },
    assets: {
      // ADR-009: trailing slashes. `/use/index.html` is served at `/use/`, and `/use?…` redirects (307) to `/use/?…`.
      htmlHandling: 'auto-trailing-slash',
      // `404.html` (WS4-02 prerenders it) for anything that isn't an asset. Not an SPA fallback.
      notFoundHandling: '404-page'
    }
    // Custom domain at cutover (08 §5): `domains: ['calendariconsgenerator.app']`. Setting `domains` turns the
    // `workersDev` default off, so add `workersDev: true` if the workers.dev staging URL must stay up.
  }
});
