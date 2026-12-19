# 03 — Architecture Decisions (ADRs) and Open Questions

**Status legend:** **Accepted** means you decided it. **Recommended default** means the plan proceeds on it unless you object.
**Open** means it's still waiting on you.

Agents must not re-litigate an Accepted ADR. To change one, use the contract-change process in `06-parallel-execution.md` §5.

**Decision log, 2026-12-19:**
- Astro is dropped and the WIP is thrown away (start fresh).
- Hosting is Cloudflare, managed with the new **`cf` CLI** rather than Wrangler.
- GA4 is kept, using the existing property.
- The Mailchimp signup is kept.
- React components use **default exports**, one folder per component with an `index.ts` barrel.
- **CSS Modules** are paired 1:1 with components. No Sass. CSS processing only as far as shadcn requires.
- **No moment.js.** Use a lighter library, or none where the browser suffices.
- Library review requested (see 09).

**Decision log, 2026-12-19 (round 2):**
- moment is **kept as a test-only dependency** of the frozen legacy oracle (OQ-11). The goldens alternative isn't used.
- **Only React components default-export.** Hooks, utils and every other module use **named exports** (OQ-12).
- **No barrels for hooks, utils or other modules:** they're imported by file path. The only `index.ts` files are component-folder barrels.
- **`@` → `src`**: anything outside the current folder is imported through the alias (`@/hooks/useHook`).
- **Localisation improvements are welcome:** where browser locale data (CLDR) differs from moment, the new output wins (ADR-005).
- **Models:** Opus 5.5 does all agent work: the integrator, the workstream leads and every task. A Haiku tier for mechanical work was
  considered and dropped the same day (ADR-016).
- **Legacy reference captures come from production** (`https://calendariconsgenerator.app`), because that's what users see (11 §3).
- **The plan runs from a script:** `scripts/orchestrator/` drives the Opus sessions, worktrees, reviews and gates, and stops for you at every
  gate (10 §7).

---

## ADR-001 — Platform: a single React codebase on Vite+ with build-time prerendering · **Accepted**

- This is a multi-page Vite+ app. **`/`** is prerendered and then hydrated. **`/updates/`** and **`/updates/<slug>/`** are prerendered and ship no JS.
  **`/use/`** is an SPA shell, rendered with `createRoot`. There's no router.
- Why not Astro: Vite+ 1.x is built on Vite 8, while Astro 6 requires Vite 7. Astro would also add a second component model and need an
  island around every React UI component on the landing page, all to serve one page and eight posts. The designer gets nothing from it.
- **The Astro WIP is discarded in full.** Content (landing copy, posts, images) is sourced from the **legacy repo**.

## ADR-002 — Static page generation mechanism · **Decided by the WS0-08 spike: the in-repo plugin**

1. **Time-boxed spike (WS0-08):** try `vite-prerender-plugin` on Vite 8 / Vite+ **together with the Cloudflare Vite plugin**.
   Accept it if it builds `/`, `/updates/` and `/updates/<slug>/` with the right head tags, CSS-module class names that match
   between the server and client builds, and no hydration warnings.
2. **Fallback:** an in-repo `build/static-pages-plugin.ts`:
   - It takes a typed route manifest.
   - In **dev**, middleware renders through `server.ssrLoadModule` + `transformIndexHtml`.
   - At **build**, it does a programmatic SSR build of `static.server.tsx`, renders each route into its *built* template, emits `sitemap.xml`, and then deletes the server bundle.
3. Prerendered trees must not use `new Date()`, `window` or randomness during render. Use `<ClientOnly>` (04 §5) for those.

**Spike outcome (WS0-08, 2026-12-19): `vite-prerender-plugin` is rejected; WS4 builds the fallback, `build/static-pages-plugin.ts`.**
Tried `vite-prerender-plugin` 0.5.15 with Vite+ 1.11.1 (Vite 8.4), `@cloudflare/vite-plugin` 2.2.0 and the Lightning CSS transformer, on a
throwaway two-template app.

| Check | `vite-prerender-plugin` | In-repo approach (probed) |
|---|---|---|
| Head tags | ✅ `lang`, `title`, `link rel=canonical` and a JSON-LD `<script>` all land in `<head>` | ✅ (we write them) |
| `/updates/<slug>/` discovery | ✅ crawled from `<a href>` | n/a: the typed manifest lists every route |
| **Per-route template** | ❌ **One template for every route** (the first HTML input). `/updates/*` got the landing template with its JS, and the prerendered `/updates/index.html` overwrote the `updates/index.html` template input. Updates pages could never ship 0 JS | ✅ each route names its template |
| **Server code out of the client** | ❌ The prerender script is a **client-build input**: the shared chunk holding `react-dom/server` (217 KB, 66 KB gz) was `modulepreload`ed by every page, and `node-html-parser` (212 KB) was emitted into the deployed assets | ✅ separate SSR build, deleted afterwards |
| **Dev parity** | ❌ `apply: 'build'`: dev serves the empty template | ✅ a `configureServer` middleware runs ahead of the Cloudflare plugin's handler and serves `server.ssrLoadModule` output inside `transformIndexHtml(template)` |
| **Build exits** | ❌ With the Cloudflare plugin present, `vp build` **never exits** after "Prerendered N pages" (killed after 45 s). Without the prerender plugin it exits in 1 s | ✅ a programmatic `build({ build: { ssr } })` with the Cloudflare plugin present exits in about 1 s |
| Trailing slashes | ❌ routes are normalised to `/updates` (the canonical lost its slash; ADR-009 wants slashes) | ✅ |
| CSS-module class names | ✅ identical (one build) | ✅ identical in the dev SSR transform, the SSR build and the client build (`Hello-module_root_ApnJAa` in all three) |

Notes for WS4 (the plugin's owner):
- Do the SSR build with `build({ build: { ssr: 'src/entries/static.server.tsx', outDir: 'node_modules/.tmp/static-pages', copyPublicDir: false } })`.
  The output must sit **inside** the project so Node resolves the externalised `react`/`react-dom`; under `/tmp` the import fails. Import it, render, then delete it.
- With the Cloudflare plugin, the client build writes to the Build Output directory (`.cloudflare/output/v1/workers/default/assets/`, confirmed
  by WS0-09 and exported from `scripts/build-output.ts`), **not `dist/`**. Emit route pages from the client environment's `generateBundle` (`this.emitFile` with the built template asset as the base) instead of writing to a hard-coded `dist/`.
- In dev, register the middleware directly in `configureServer` (not in a returned post-hook) so it runs before the Cloudflare plugin's asset handling.
- The Cloudflare plugin's own `prerenderWorker` option prerenders inside a Worker for framework SSR. It was considered and isn't needed for an assets-only site.

## ADR-003 — UI components: shadcn/ui primitives + KokonutUI · **Accepted** (KokonutUI was your choice)

- KokonutUI installs through the shadcn CLI (`@kokonutui` registry) and depends on shadcn/ui primitives, Tailwind v4, `motion` and
  `lucide-react`. Rule: **precision controls use shadcn/ui, delight uses KokonutUI** (WS3 vets each Kokonut pick for SSR safety,
  accessibility, reduced motion and size).
- Colour picker: `react-colorful` in a shadcn Popover, which keeps the legacy preview-while-dragging, revert-on-cancel behaviour. Icons: `lucide-react`.
  Brand icons (Reddit, PayPal) are local SVG components.
- Vendored shadcn and Kokonut files live in `src/components/ui/` and `src/components/kokonutui/`, **unmodified except for tokens**, so `shadcn add`
  and `shadcn diff` keep working. They're the **only** place Tailwind utilities appear (ADR-014). They keep their upstream naming and named
  exports (exempt from ADR-008), but **not** from type checking.

## ADR-004 — State: Zustand, small domain stores · *Recommended default*

- Four stores: `useDesignStore`, `usePreferencesStore`, `useFontsStore`, `useGenerationStore`. Each has typed actions and
  sibling `selectors.ts`. Derived values (available fonts, painter factors) are **selectors, never stored state**.
- Persistence goes through a legacy-key storage adapter (02 §9), not the `persist` middleware's blob.
- Toasts use `sonner` (shadcn's toast) directly. Components select narrowly, using `useShallow` for multi-field picks.
- Initial state is hydrated synchronously before the first render, as legacy does.

## ADR-005 — Dates and locale: **no library** (Intl + small curated rules) · **Accepted direction**, details are a recommended default

- **moment is removed from the application.** The full mapping from moment token to platform API is in 09 §4. In summary:
  - **Names:** `Intl.DateTimeFormat` (`weekday`/`month`, `long`/`short`) with **`timeZone: 'UTC'`** over `Date.UTC(...)` instants.
    This way the user's time zone and DST can never shift a calendar day.
  - **Numbers:** `Intl.NumberFormat(locale, { minimumIntegerDigits, useGrouping: false })`.
  - **Two-letter weekday (`dd`) and ordinals (`Do`/`Mo`):** Intl can't do these, so `src/domain/format/locale-rules.ts` holds a
    **small, typed, hand-curated** set:
    - `dd`: a default strategy of Intl short, minus the trailing dot, first 2 graphemes. Per-language overrides are `narrow` or an explicit 7-item list.
    - Ordinals: `Intl.PluralRules({ type: 'ordinal' })` for English, plus per-language functions (day vs month) for the priority locales.
      Everything else falls back to the plain number.
    - The rules are seeded from moment's MIT-licensed locale definitions for the priority locales only (with attribution), then **verified**
      by the differential test.
- **Dates:** `CalendarDate { year, month, day }` (about 40 lines, `Date.UTC` maths). Its API mirrors `Temporal.PlainDate` so it can be swapped
  once Safari ships Temporal (Firefox 139+ and Chrome 144+ already have it). No polyfill in the meantime.
- **Locale list:** `Intl.DateTimeFormat.supportedLocalesOf` + `Intl.DisplayNames`. Legacy stored codes (`en_AU`) are normalised on read.
- The formatter is **synchronous**: `createFormatter(locale)`, cached per locale. There are no locale chunks to lazy-load.
- **Parity policy · Accepted ("improvements welcome"):**
  - `en*` stays **exact** everywhere. Pixel parity runs in `en`, and English output is identical in moment and Intl anyway.
  - For every other locale, the **browser's CLDR data wins** wherever it differs from moment's frozen locale files. That covers names,
    punctuation and case (e.g. es `lun.` → `lun`).
  - `dd` and ordinals for the priority locales start as exact ports of moment's rules. Where moment was wrong or out of date, a deliberate
    correction is allowed.
  - Every difference is pinned in `tests/fixtures/accepted-format-diffs.json` with a one-line `reason`, so changes are intentional and
    visible. The integrator reviews them in the PR; they don't need you diff by diff (07 §4).
- **Localisation improvements in scope** (each one is a deliberate change, listed here so review doesn't reject it as "unspecified"):
  - **L1** CLDR names, as above.
  - **L2** Locale codes moment didn't have (it silently fell back to English) now render in their own language.
  - **L3** The locale picker labels each locale **in its own language and in English** ("Deutsch (Österreich) · German (Austria)").
    Search matches either label.
  - **L4** The first-visit default is the best match across **all** of `navigator.languages`
    (`Intl.DateTimeFormat.supportedLocalesOf`). Legacy only tried the first entry. A stored `preferredLocale` still wins.
  - **L5** A locale change applies live, with no reload (Q8).
- **moment in tests only · Accepted (OQ-11):** it remains a devDependency of the **frozen legacy oracle** (`tests/legacy-oracle/`). It's never
  bundled, it's banned from `src/`, and it's **deleted at G4** together with the oracle.

## ADR-006 — Design codec and URL versioning · *Recommended default*

- `src/domain/design/codec.ts` is the only code that touches URL params:
  `URLSearchParams → raw record → legacy migrations → decode → Design`, with field-level fallback to the default and warnings.
  It never throws.
- **Hand-written, typed field decoders** (`bool`, `num(range)`, `enumOf`, `hex`, `font`). There's no schema library, because the legacy
  quirks (`!== 'false'`, `parseFloat || default`, percent wins over factor) are clearer as explicit code than as schema
  transforms, and it costs 0 KB.
- Two decoders: `decodeLegacy` (no `v`, exact legacy rules plus the listed fixes) and `decodeV2` (`v=2`, where `0` is a real value).
  The encoder writes `v=2` **plus every legacy key**, so links stay readable by the legacy app during the rollback window.
- The URL is updated with `history.replaceState`.

## ADR-007 — Rendering and export · *Recommended default*

- `paintIcon(ctx, spec, painterOptions, formatter)` is a pure function over a `Canvas2DLike` interface, and an exact port of the 02 §4 maths
  (including the hand-rolled quadratic `roundRect`).
- `toPainterOptions(design, size)` holds every legacy mapping: percent→factor `toFixed(2)`, radius `20 → 0`, and the Q1 fix.
- **Export:** paint into one reusable canvas, `toBlob('image/png')`, then feed an **async iterable** of `{ name, input, lastModified }` to
  **`client-zip`** (lazy-loaded, STORE-only, which matches legacy) and call `.blob()`. Progress comes from the iterable. Download via
  `URL.createObjectURL` + `<a download>`.
- Preview canvases are DPR-aware and resized with a `ResizeObserver`. Export stays at 280px, DPR 1.
- Deferred: generation in a Worker with OffscreenCanvas.

## ADR-008 — Code conventions · **Accepted** (your format)

**React components**, one per folder, a barrel, and a **default export** of a `const` arrow function:

```
MyComponent/
├── MyComponent.tsx          # the component (default export) + its exported Props type
├── MyComponent.module.css   # optional, belongs ONLY to MyComponent (ADR-014)
├── MyComponent.test.tsx     # optional
└── index.ts                 # barrel: re-exports only
```

```tsx
// MyComponent.tsx
import classes from './MyComponent.module.css';

export type MyComponentProps = {
  readonly label: string;
};

const MyComponent = ({ label }: MyComponentProps) => {
  return <div className={classes.root}>{label}</div>;
};

export default MyComponent;
```

```ts
// index.ts
export { default } from './MyComponent';
export type { MyComponentProps } from './MyComponent';
```

- Import components through the folder: `import MyComponent from '@/components/shared/MyComponent';`.
- **Folder name = file name = component name**, in PascalCase. One component per `.tsx`. A component's private sub-component gets **its own
  sub-folder** inside the parent (`DateSection/FormatPicker/…`).
- **Everything that isn't a component uses named exports · Accepted:** hooks, utils, stores, selectors, domain, render, platform and config.
  Default exports are for React components only.
  - Hooks: one per file, and the file is named after the hook (`useFormatter.ts` exports `useFormatter`). Zustand stores are hooks too
    (`store/design/useDesignStore.ts`).
    **Global** hooks live in `src/hooks/`. A hook private to one component sits next to it.
  - Utils: **global** utils live in `src/utils/` as small single-purpose files (`yield-to-main.ts`). Domain logic stays in `domain/`.
- **Barrels · Accepted:** the **only** `index.ts` files are component-folder barrels. Hooks, utils, stores, domain, render, platform
  and features have **no barrel**. Import the file itself:

  ```ts
  import { useFormatter } from '@/hooks/useFormatter';
  import { useDesignStore } from '@/store/design/useDesignStore';
  import { decodeDesign } from '@/domain/design/codec';
  import type { HexColor } from '@/domain/design/types';
  import CustomizePanels from '@/features/customize/CustomizePanels';   // a component folder → its index.ts
  ```

  This removes the legacy mega-barrel and its circular imports (01 §1.1, item 6), keeps tree-shaking trivial, and means no file is edited by every
  workstream.
- **Imports · Accepted:** `@` → `src` (tsconfig `paths` plus Vite `resolve.alias`, 04 §6).
  - **Anything outside the current folder** is imported via `@/…`, from anywhere in the project, including `tests/` and `scripts/`.
  - `./` is allowed only for the current folder and its own sub-folders: the component's `./X.module.css`, the barrel's `./X`, a colocated
    test, hook or private sub-component (`./FormatPicker`).
  - **`../` is banned.**
- `scripts/check-architecture.ts` enforces it:
  - `index.ts` exists only in component folders, and only re-exports;
  - a component file default-exports exactly one component whose name matches the file;
  - non-component modules have no default export;
  - a CSS module is imported only by its same-named component;
  - no `../` imports;
  - no deep imports into another component's private sub-folders;
  - and the import boundaries in 04 §2.
- **Typing:** `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, no `any`, type-aware lint, **typed CSS-module class names** (ADR-014).

## ADR-009 — Routes, URLs and SEO · *Recommended default*

| Route | Kind | Notes |
|---|---|---|
| `/` | prerendered + hydrated | canonical, OG, JSON-LD `WebApplication` |
| `/use/` | SPA shell | **Legacy share links on both `/use?…` and `/use/?…` must keep working** |
| `/updates/`, `/updates/<slug>/` | prerendered, 0 JS | |
| `/change_log/…` → `/updates/…` | **301** | |

Trailing slashes everywhere. `sitemap.xml` is generated. `robots.txt` and `ads.txt` live in `public/`.

## ADR-010 — Analytics, ads, signup, errors

- **GA4 · Accepted.** Use the existing GA4 property. Its `G-` measurement ID comes from `VITE_GA4_ID`. *(Legacy code only contains the old
  `UA-` ID. Check GA4 Realtime while browsing prod. If nothing shows, prod has been sending nowhere since 2023, and the new site is the fix.)*
  - There's a typed `track(name, params)` over an event map (02 §13, with the Q9 labels fixed). Adapters: `ga4`, `console` and `noop`.
  - Optional evaluation: **Cloudflare Zaraz** running GA4 from the edge (09 §7).
- **AdSense · Recommended default.** An `AdSlot` component with no library. For EEA/UK/CH consent, use **AdSense's built-in Privacy & messaging**
  (Google's own certified CMP), configured in the AdSense console. No third-party CMP library.
- **Mailchimp · Accepted (keep).** It's the same JSONP endpoint and audience, ported into a typed helper. It's repaired, because it's broken in legacy:
  `ref.current`, an `encodeURIComponent`'d email, the honeypot kept, and a success/failure UI state. A future option is a Worker proxy to the
  Mailchimp API (no script injection), but it's out of scope.
- **Errors · Open (OQ-7).** A recommended default is shown below; see OQ-7 at the end of this file.
  - The recommendation is an `ErrorReporter` port with **lazy-loaded Sentry**: a 1 KB buffer catches early errors, and the SDK loads on idle or on the first error.
  - The no-library alternative is `error`/`unhandledrejection` → `sendBeacon('/api/errors')` → a tiny Worker route → Workers Logs. It
    has no grouping or source maps.

## ADR-011 — Hosting: Cloudflare Workers static assets, managed with `cf` · **Accepted**

- **`cf`** is Cloudflare's new CLI (launched 2026-09-28, **open beta**). It covers the whole Cloudflare API and uses a typed **`cloudflare.config.ts`**
  instead of `wrangler.jsonc`. It's built on the **Cloudflare Vite plugin**, `cf deploy` deploys, and static sites need no config to start.
  Wrangler gets a final "use cf" major version once the beta ends, then 18 months of maintenance.
- **What wasn't documented** when the plan was written (all confirmed by the spike below) for static assets: the equivalents of `html_handling`, `not_found_handling` and `run_worker_first`, whether
  `_redirects`/`_headers` carry over (they're a Workers Static Assets platform feature, so they're expected to), the preview/branch deploy commands,
  custom-domain commands, the CI token variable and the **telemetry opt-out** (it's on by default). The **WS0-09 spike** confirms each of these, plus whether
  Vite+ and the Cloudflare Vite plugin coexist.
- **Policy:** `cf` for everything. If the spike finds a gap, use Wrangler **for that single operation only**, recorded in this ADR,
  and remove it when `cf` closes the gap.
- **Service-worker kill switch (critical):** legacy `next-offline` registered a service worker. Ship a self-unregistering SW at the same URL
  (verify the path in prod; the `next-offline` default is `/service-worker.js`), as described in 08 §2.

**Spike outcome (WS0-09, 2026-12-20): `cf` covers everything the plan needs. No Wrangler fallback.**
Tried `cf` 1.2.0 with `@cloudflare/vite-plugin` 2.2.0 and Vite+ 1.11.1 on the WS0 skeleton, and checked each result locally and on
`workers.dev`.

| Check | Confirmed |
|---|---|
| (a) **Vite+ and the Cloudflare plugin coexist** | ✅ `cf dev` → "Delegating to vp dev"; `cf build` and `cf deploy` → "Delegating to vp build". `vp dev` runs the Workers runtime: `/use` → 307 `/use/` and unknown paths get `404.html`, as in production. `cf init .` on the skeleton says "Setting up the existing project" and changes nothing (it's already set up). `cf migrate` doesn't apply: there's no Wrangler config |
| (b) **Static-asset keys** (`worker.assets` in `cloudflare.config.ts`) | `htmlHandling`: `'auto-trailing-slash'` (default), `'force-trailing-slash'`, `'drop-trailing-slash'`, `'none'`. `notFoundHandling`: `'404-page'`, `'single-page-application'`, `'none'` (default). `runWorkerFirst`: `boolean` or path patterns (`!` excludes), default `false`, so it isn't set: there's no Worker script. `basePath` (default `/`). **There's no directory key.** The Vite plugin writes the client build to the Build Output directory **`.cloudflare/output/v1/workers/default/assets/`** and overrides `build.outDir` to do it. That directory is the build output: wherever these docs say `dist/`, they mean it. Its path is exported from `scripts/build-output.ts` |
| Trailing slashes, verified on `workers.dev` | `/use` → **307** `/use/`. `/use?bg=…&v=2` → 307 `/use/?bg=…&v=2` (the query string survives). `/use/index.html` → 307 `/use/`. `/index.html` → 307 `/`. The platform uses 307, not 301, for these |
| 404 | `/nope` → 404 with the `404.html` body |
| (c) **`_redirects` and `_headers`** | ✅ Honoured on `workers.dev` and by `vp preview` (`/change_log/x` and `/change_log/x/` → 301 `/updates/x/`; the `/*` headers are on every response; `/assets/*` is `immutable`). ❌ **`vp dev` ignores both**, because Vite serves `public/` itself. E2E checks for redirects and headers (E4) must run against `vp preview` or a deploy. `_headers` rules also apply to 404 responses, so a missing `/assets/x` 404 is sent with `immutable` |
| (d) **Previews** | `cf previews deploy [--preview-name <name>]` (the name defaults to the CI or Git branch). It prints JSON with `preview_urls` (`https://<name>-calendar-icons-generator.<subdomain>.workers.dev`) and a per-deployment URL. Previews get `X-Robots-Tag: noindex` automatically. Clean up with `cf previews delete <name> --worker calendar-icons-generator --force`. `cf workers versions create` uploads a version without deploying it. Preview URLs need `previewUrls`, which defaults to `workersDev` |
| (e) **Custom domain** | Config, not a command: `worker.domains: ['calendariconsgenerator.app']`, or `{ hostname, production, previews }` objects, applied by `cf deploy` (preview uploads use the existing domains). The zone must be on Cloudflare. **Setting `domains` turns the `workersDev` default off**, so add `workersDev: true` to keep the staging URL. Not exercised: it changes DNS, and that's the cutover (08 §5) |
| (f) **CI** | `CLOUDFLARE_API_TOKEN` (takes precedence over the OAuth login) plus `CLOUDFLARE_ACCOUNT_ID` (or `accountId` in config; a mismatch fails the deploy). In CI and agent sessions, `cf` skips prompts and reports failures as a JSON record on the last stderr line. `--force` skips generated confirmations. `cf deploy` replaces an active traffic split without asking when stdout isn't a terminal. The token's permission set is chosen when WS6d creates it |
| (g) **Telemetry** | On by default. Off per invocation with `CF_SEND_TELEMETRY=false` or `DO_NOT_TRACK=1` (the Vite plugin also honours `DO_NOT_TRACK`), or per machine with `cf cli telemetry disable` (done on the orchestrator's machine on 2026-12-20). **CI sets both variables.** `cf cli telemetry status` shows the state |
| **Placeholder deploy** | `cf deploy` → `https://calendar-icons-generator.denno020.workers.dev` (the staging URL in 08 §1) |

Notes:
- `vp build` exits in under a second with the plugin. `cf deploy --prebuilt` uploads an existing Build Output without rebuilding, and
  `cf deploy [directory]` uploads a prebuilt assets-only directory.
- `vp preview` serves the Build Output through the Workers runtime, so it's the closest local match to production (redirects, headers, 404).

## ADR-012 — Testing · *Recommended default*

`vp test` (Vitest) runs unit tests in Node and canvas and component tests in **browser mode**. Playwright runs E2E. A frozen **legacy oracle** proves
pixel and text parity. Details are in 07.

## ADR-013 — Formatting and lint · *Recommended default*

- `vp fmt` (Oxfmt) mirrors the legacy prettier config: `singleQuote: true`, `tabWidth: 2`, `trailingComma: 'none'`. It also formats CSS where the pinned
  Oxfmt version supports it (WS0 verifies).
- `vp lint` (Oxlint) is type-aware, with typecheck on: recommended + react + react-hooks + import (`no-cycle`) + typescript
  (`no-explicit-any: error`, `consistent-type-imports`, `no-floating-promises`).
- `no-restricted-imports` blocks the "deliberately not used" packages (09 §5).
- Pre-commit runs `vp staged` → `vp check --fix`.

## ADR-014 — Styling: CSS Modules 1:1 with components, design tokens, Tailwind only for vendored code · **Accepted**

- **Our components** (features, marketing, shared composites) are styled with **`<Component>.module.css`**, which **belongs to exactly one
  component**. No CSS module is shared between components. There's no cross-file `composes`, and no global CSS beyond tokens and resets.
- **Plain modern CSS:** native nesting, custom properties, `:has()`, container queries, `light-dark()` where it helps. **No Sass, no PostCSS
  config.** Vite's CSS pipeline uses the **Lightning CSS** transformer (`css.transformer: 'lightningcss'`) for CSS Modules, nesting
  lowering and prefixing. Tailwind v4 brings its own Vite plugin.
- **Tokens:** `src/styles/theme.css` defines the CSS custom properties **once**, using shadcn's variable names (`--background`, `--primary`, …)
  mapped to the brand and legacy dashboard palette (02 §12), with a `.dark` override. CSS Modules and vendored shadcn components read
  the same variables, so a theme change applies everywhere.
- **Tailwind:** present **only** because shadcn and Kokonut require it. Its classes appear only inside `src/components/ui/**` and
  `src/components/kokonutui/**`. The architecture check rejects string-literal `className` values outside vendored folders. Ours must
  come from `classes.x` (optionally joined with `clsx`).
- **Cascade:** Tailwind v4 emits utilities inside `@layer`. Our CSS-module rules are **unlayered**, so they win over vendored utilities when a
  composite passes `className={classes.x}` to a shadcn component, without specificity hacks.
- **Typed class names:** the WS0-10 spike chooses between `vite-css-modules` (`generateSourceTypes`, a `.d.ts` next to each module) and a
  small in-repo generator using `lightningcss`'s CSS-modules export map. Either way, `classes.nonExistent` is a type error.
  Class names are written camelCase in CSS, with no `localsConvention` transform.
- **SSR and prerender:** scoped class names must be deterministic and identical across the server and client builds. A build test fails on a hydration mismatch.

**Spike outcome (WS0-10, 2026-12-20): Lightning CSS with a fixed pattern, and typed class names from an in-repo generator (option B).**
Tried on the WS0 skeleton with Vite+ 1.11.1, Lightning CSS 1.33.0, Tailwind 4.3.5, the vendored shadcn `Button` and `Card`, and the
Cloudflare plugin present.

| Check | Result |
|---|---|
| Config | `css: { transformer: 'lightningcss', lightningcss: { cssModules: { pattern: '[name]_[local]_[hash]' } } }` and `build.cssMinify: 'lightningcss'`. A class `override` in `CascadeProbe.module.css` becomes `CascadeProbe-module_override_u63bdG` |
| **Deterministic names** | ✅ The same name in the client build, a programmatic SSR build (`build({ build: { ssr } })`) and the dev server. ✅ The same name when built from a different directory: Vite passes `projectRoot` to Lightning CSS, so `[hash]` comes from the root-relative path, and worktrees and CI agree |
| **`classes.missing` is a type error** | ✅ TS2339 in `vp check`. tsrs resolves `X.module.css.d.ts` (and `X.module.d.css.ts`) ahead of Vite's ambient `*.module.css` declaration. Without a declaration, every class falls back to `string \| undefined` and **nothing fails**, so a missing file has to be caught separately (below) |
| **Module class beats the vendored utility** | ✅ `<Button className={classes.override}>` renders with the module's red background over `bg-primary`. Unlayered beats layered, with no specificity tricks |
| **Dark-mode tokens** | ✅ A module rule using `var(--background)` and a vendored `Card` (`bg-card`) both switch when `.dark` is on `<html>` |
| (A) `vite-css-modules` 1.16.1 | Works on Vite+ (it generated `.d.ts` files during `vp build`), but **rejected**: it replaces Vite's CSS-module handling with its own patched pipeline (risk R4 on a young Vite+), adds 19 packages including `postcss-modules`, generates types only when Vite processes a file (a separate CLI that loads the whole Vite config is needed before `vp check`), and its files carry `@ts-nocheck` |
| (B) **in-repo generator: chosen** | `scripts/css-module-types.ts`, about 150 lines, using `lightningcss` (a devDependency pinned to **1.33.0**, the version Vite resolves). Class names come from the same compiler as the build. It rejects non-camelCase class names. Vite's CSS pipeline is untouched |

**How it runs:**
- `pnpm css-types` (`node scripts/css-module-types.ts`) regenerates every declaration and deletes orphans. `--check` fails on a missing, stale or orphaned declaration, or a non-camelCase class. CI runs it before `vp check`.
- The `cssModuleTypes()` dev plugin rewrites a declaration when its module is saved, added or deleted under `vp dev`.
- The pre-commit hook regenerates and stages the declarations of staged CSS modules (`--stage`), before `vp check --fix`.
- **The generated `X.module.css.d.ts` files are committed.** A fresh worktree, the pre-commit hook and the orchestrator's agents then type-check
  with no generation step, and class-name changes show up in review. Because a missing declaration fails nothing on its own (see above), CI's `--check` is the guard.
- The guarantees stay under test in `tests/css-modules/CascadeProbe/` (browser project).

## ADR-015 — Library policy: platform first · **Accepted direction**

See **09** for the full review. Headlines:
- **Removed:** moment, JSZip, file-saver, react-bootstrap, react-slider, react-icons, react-adsense, pickr, prop-types, classnames,
  isomorphic-unfetch, Google Fonts, the polyfill service, next-offline, Babel, Jest, ESLint and Prettier.
- **Added runtime:** React 19, Zustand, the shadcn/Kokonut set, `react-colorful`, `client-zip` (lazy), and optionally Sentry (lazy).
- **Dropped from the previous draft of this plan:** `zod`, `jszip`, `yaml`, the generated moment locale tables, the clipboard `execCommand` fallback, and Google Fonts.

## ADR-016 — Agent orchestration and models · **Accepted** (details in 10)

- **Opus 5.5 for everything:** the integrator, one **lead per active workstream** (a top-level session in its own worktree), and every
  task within a stream. A lead may optionally use Opus subagents with worktree isolation for independent, repeated pieces, such as locale
  files or landing sections.
- **Effort is the cost lever** (10 §3). Use `high` for exactness-critical work and reviews, `xhigh` for spikes, contract changes and the
  cutover, and `medium` for routine ports and content.
- **Rejected: Haiku 5.5 workers on task cards.** The per-token saving is large, but writing exhaustive cards and reviewing every diff costs
  nearly as much as doing the work. Rework risk is high on a brand-new toolchain, and the process adds rails to maintain: agent definitions,
  a scope-check script and calibration.
- **Shared guidance** lives in `CLAUDE.md` (WS0-20): the conventions, the known traps from older stacks, and the gate commands.

---

## Open questions

| # | Question | Status / default |
|---|---|---|
| OQ-1 | Drop Astro? | ✅ **Yes**. The WIP is discarded |
| OQ-2 | Hosting | ✅ **Cloudflare**, via `cf` |
| OQ-3 | Analytics | ✅ **GA4**, existing property. *Need: the `G-` measurement ID for `VITE_GA4_ID`* |
| OQ-4 | Mailchimp | ✅ **Keep** (repaired) |
| OQ-5 | Rendering parity policy: exact parity plus the listed [FIX]es (02 §15), with Q2/Q3 deferred to "renderer v2"? | Open. Default: yes |
| OQ-6 | Exports | ✅ **Default exports for components only** (ADR-008). Everything else is named (OQ-12) |
| OQ-7 | Error reporting: lazy Sentry, the no-library Worker beacon, or none for now? | Open. Default: lazy Sentry |
| OQ-8 | Keep the 3 AdSense slots, using Google's built-in consent messaging? | Open. Default: yes |
| OQ-9 | Responsive designer at launch, or after? | Open. Default: after (P2) |
| OQ-10 | Should the footer's "Version" link point to `/updates/` instead of the Notion page? | Open. Default: `/updates/` |
| OQ-11 | Is moment acceptable as a **test-only** devDependency of the legacy oracle until G4? | ✅ **Yes** (ADR-005) |
| OQ-12 | Hooks and other non-component modules: named exports, or default exports like components? | ✅ **Named.** No barrels for them, `@/` imports (ADR-008) |
