// Where `vp build` writes the site (ADR-011, WS0-09).
// The Cloudflare Vite plugin forces the client build into the Build Output Specification directory and ignores
// `build.outDir`, so this is the deployable output, not `dist/`. Build-output tests (07 §9), E2E and check scripts
// read the path from here. Plain data with no imports, so bare `node` can read it.

/** Root of the Build Output, which `cf deploy --prebuilt` uploads. */
export const BUILD_OUTPUT_DIR = '.cloudflare/output/v1';

/** The static assets of the default Worker: every page, `_headers`, `_redirects`, `404.html` and `assets/`. */
export const BUILD_ASSETS_DIR = `${BUILD_OUTPUT_DIR}/workers/default/assets`;
