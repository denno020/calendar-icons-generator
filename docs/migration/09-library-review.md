# 09 — Library Review

Reviewed 2026-12-19. This covers every dependency in the legacy app, plus everything this plan proposes to add.
Sizes are approximate (min+gzip) and are only here to show orders of magnitude. WS0 records the real numbers from the build.

## 1. Policy: platform first

A dependency has to earn its place. In order of preference:

1. **The platform:** a browser API (`Intl`, `URLSearchParams`, Canvas, Clipboard, `<a download>`, Streams, CSS nesting and custom
   properties) or a Node built-in, for build scripts.
2. **A dependency the stack already requires:** shadcn/ui and KokonutUI pull in Radix, `tailwindcss`, `clsx`,
   `tailwind-merge`, `class-variance-authority`, `lucide-react`, `motion` and `sonner`. Reuse them rather than adding parallel libraries.
3. **A small, focused, tree-shakeable library** that solves something genuinely fiddly, such as a zip container or a colour-picker UI.
4. **A large library only when it pays for itself** (error tracking), and then **lazy-loaded** so it costs nothing on first load.

`scripts/check-architecture.ts` fails the build if a package listed in §5 ("deliberately not used") appears in `src/`.

## 2. Legacy dependencies: verdicts

| Legacy package | Used for | Verdict | Replacement |
|---|---|---|---|
| `next`, `@zeit/next-css`, `@zeit/next-sass`, `node-sass` | framework, SCSS | **Remove** | Vite+ (ADR-001). CSS Modules are native in Vite. No Sass |
| `next-offline` | service worker | **Remove** | SW kill switch at the legacy path (ADR-011). PWA is post-launch |
| `react`, `react-dom` 16 | UI | **Upgrade** | React 19 |
| `bootstrap` (CDN), `react-bootstrap` | layout, modals, forms (22 files) | **Remove** | shadcn/ui primitives + CSS Modules |
| `moment` (with all locales, about 70 KB+) | every date and locale string (8 files) | **Remove** | **No library:** `Intl` plus a small curated rules module (ADR-005, §4) |
| `@simonwep/pickr` | colour picker | **Replace** | `react-colorful` (about 2.8 KB) inside a shadcn Popover. The native `<input type=color>` was considered (below) |
| `react-slider` | sliders | **Replace** | shadcn Slider (Radix). It supports `inverted`, which the border radius needs |
| `react-icons` | 19 icons (Fa/Md/Go) | **Replace** | `lucide-react` (already required by shadcn and Kokonut, tree-shaken per icon). Reddit and PayPal become two inline SVG components |
| `react-adsense` | AdSense slots (3 files) | **Remove** | No library: an `AdSlot` component that pushes to `adsbygoogle` |
| `file-saver` | zip download | **Remove** | No library: `URL.createObjectURL` + `<a download>` |
| vendored `jszip.min.js` 3.2.1 (219 KB source, about 25–30 KB gz as npm) | zip | **Replace** | **`client-zip`** (about 2.6 KB gz, no dependencies). It's STORE-only, which matches legacy: JSZip's default compression is `STORE`, and the PNGs are already deflated. It streams, so progress comes for free |
| `classnames` | 1 file | **Remove** | `clsx`, which shadcn already requires |
| `prop-types` | 11 files | **Remove** | TypeScript |
| `isomorphic-unfetch` | **unused** | **Remove** | nothing |
| `babel-eslint`, `eslint`, `eslint-plugin-react(-hooks)` | lint | **Replace** | Oxlint via `vp lint` |
| `prettier` | format | **Replace** | Oxfmt via `vp fmt` |
| `jest`, `babel-jest`, `@testing-library/react`, `identity-obj-proxy`, `@babel/preset-*`, `.babelrc` | tests | **Replace** | Vitest via `vp test` (Node and browser mode) + Playwright |
| `lighthouse` | manual audits | **Replace** | `@lhci/cli` in CI only |
| Bugsnag (self-hosted `error-capture.js`) | errors | **Replace** | Open question OQ-7. Lazy-loaded Sentry is recommended (§3) |
| `polyfill-fastly.io` script | ES2015–2019 polyfills | **Remove** | nothing (evergreen targets) |
| Google Fonts `<link>` (Montserrat) | UI font | **Replace** | **Self-host** a subsetted variable `woff2` in `public/fonts/` with `@font-face` and `preload`. That removes a render-blocking third-party request and a CSP origin. No package needed |
| gtag.js (UA) | analytics | **Keep the mechanism, change the ID** | GA4 with the existing property's `G-` measurement ID (ADR-010). Optional: evaluate **Cloudflare Zaraz** to load GA4 from the edge, so there's no gtag.js in the browser (check pricing and limits first) |
| Mailchimp JSONP | signup | **Keep** (decision) | Same endpoint and audience. Repaired: fix the ref bug and URL-encode the email. No library |

Legacy in-house utilities:

| Utility | Verdict |
|---|---|
| `debounce.js` | Remove. Use rAF-throttled handlers, or a 5-line typed helper if one is really needed |
| `useIIFE` | Remove. Plain functions |
| `version-compare` | Remove. It's imported but never called |
| `useWebPSupport` | Remove. `<picture>` handles it |
| `canvas-to-favicon` (vendored) | Rewrite as about 10 lines (set `link.href`). Drop the Firefox element-swap hack after a check in WS6 QA |
| `useClipboard` with the `execCommand` fallback | Simplify to `navigator.clipboard.writeText` (available in every evergreen browser on HTTPS after a user gesture). On failure, show the URL in a toast |
| `detect-font` (DOM `offsetWidth` probing) | Keep the idea, change the method: **canvas `measureText`** comparisons (no layout or reflow), chunked. WS2 checks it detects the same set as the DOM method on the CI image |
| `LocalStore` | Rewrite as typed accessors over the legacy keys (WS2) |

## 3. Proposed runtime dependencies (the complete list)

| Package | Why it's here | Notes |
|---|---|---|
| `react`, `react-dom` 19 | UI | |
| `zustand` 5 | state (your choice) | about 1 KB |
| shadcn/ui set (CLI-vendored): Radix primitives, `class-variance-authority`, `tailwind-merge`, `clsx`, `tw-animate-css`, `cmdk` (Command), `sonner` (toasts), `lucide-react` | required by the chosen UI library | Used **only** by vendored components, except `clsx` (our class joining) and `lucide-react` (icons) |
| `tailwindcss` 4 + `@tailwindcss/vite` | **only because shadcn and Kokonut need it** | We don't write utilities in our components (ADR-014). No PostCSS config |
| `motion` | required by KokonutUI | Kept out of the designer's initial bundle. Kokonut picks are landing-only or lazy-loaded (budget in 07 §10) |
| `react-colorful` | colour picker UI | about 2.8 KB. Stable and tiny (last major release 2022, peer `react >= 16.8`) |
| `client-zip` | zip container | about 2.6 KB gz. **Lazy-loaded** when Generate is clicked |
| `@sentry/browser` *(if OQ-7 = Sentry)* | error tracking | **Lazy:** a 1 KB in-house buffer catches `error`/`unhandledrejection` and loads the SDK on idle or on the first error |

**Considered and rejected for runtime:** `zod` / `valibot` (the codec is 22 quirky fields; hand-written decoders are clearer and cost 0 KB, ADR-006),
`date-fns` / `dayjs` / `luxon` (Intl covers it, §4), `Temporal` polyfill (§4), `jszip` / `fflate` (compression is pointless for PNGs),
`file-saver`, any router (`wouter`, `react-router`; there's one route per document), `lodash`, an i18n framework (the UI is English-only,
and only the icons are localised), and the native `<input type=color>` (inconsistent OS pickers, a separate window on macOS Safari, no
cancel/revert semantics. Revisit if consistent in-page pickers ship natively).

## 4. Replacing moment: what the platform does and doesn't cover

| Legacy moment use (02 §5) | Platform replacement | Gap? |
|---|---|---|
| `dddd` / `ddd` weekday names | `Intl.DateTimeFormat(locale, { weekday: 'long' \| 'short', timeZone: 'UTC' })` | Small punctuation and case differences in some locales (e.g. es `lun.` vs `lun`). CLDR wins, since it's the more current data. Pinned in 07 §4 |
| `MMMM` / `MMM` month names | `Intl.DateTimeFormat(locale, { month: 'long' \| 'short', timeZone: 'UTC' })` | Same as above |
| `DD` / `D` / `MM` / `M` | `Intl.NumberFormat(locale, { minimumIntegerDigits: 2 \| 1, useGrouping: false })` (locale digits, no `日` suffix) | Some locales differ in digits from moment's `postformat` (e.g. hi). CLDR wins |
| `dd` (two-letter weekday) | **Not in Intl.** Default rule: Intl `short`, trailing `.` stripped, first 2 graphemes (`Intl.Segmenter`). Per-language overrides in `locale-rules.ts` (`narrow` for zh/ar, explicit 7-item lists for pt/pl/tr/fi…) | Small curated data |
| `Do` / `Mo` (ordinals) | **Not in Intl.** `Intl.PluralRules({ type: 'ordinal' })` for English (`st/nd/rd/th`). Per-language rules in `locale-rules.ts` (fr `1er`, de/da/nb/fi/pl/cs `1.`, es/it/pt `1º`, nl `1ste/2de`, sv `1:a`, ja/zh `日`/`月`, ko `일`/`월`, ru/uk `-го`/`-й`, tr `'inci`…). Day vs month variants. Fallback is the plain number | Small curated data |
| `add(1, 'days' \| 'months')`, `isBefore`, parsing | In-house `CalendarDate` (about 40 lines) using `Date.UTC` maths and **UTC formatting**, so the user's time zone and DST can never shift a day | none |
| global `moment.locale()` | An explicit `locale` argument everywhere | none |
| 435-entry locale list | `Intl.DateTimeFormat.supportedLocalesOf` + `Intl.DisplayNames` | It improves: moment silently fell back to English for codes it didn't have |

**Temporal:** `Temporal.PlainDate` is exactly what `CalendarDate` models. It has shipped in Firefox 139+ and Chrome 144+, but **not yet in stable
Safari** (Dec 2026). Keep `CalendarDate`'s API close to `PlainDate` (`year`, `month`, `day`, `add`, `dayOfWeek`) so it can be swapped once
Safari ships, without a polyfill (about 20 KB+) in the meantime.

**Where moment still exists:** **only** as a devDependency of the frozen legacy oracle (`tests/legacy-oracle/`). It's never
bundled and is banned from `src/` by the architecture check, and it's deleted with the oracle at G4. Without it, nothing could
*prove* the new output matches the old. If you'd rather it never enters the new repo at all, the alternative is in 07 §2.

## 5. Deliberately not used

`moment`, `date-fns`, `dayjs`, `luxon`, `@js-temporal/polyfill`, `zod`, `valibot`, `yup`, `jszip`, `file-saver`, `lodash`, `classnames`,
`prop-types`, `react-router`, `wouter`, `sass`, `postcss` (config or plugins), `styled-components` / CSS-in-JS, `react-icons`,
`react-adsense`, `@fontsource/*`, `yaml`, `gray-matter`, `fast-check`.

## 6. Dev and build dependencies

| Package | Why |
|---|---|
| `vite-plus` (pinned) | `vp` toolchain: Vite 8, Vitest, Oxlint, Oxfmt, staged hooks |
| `@vitejs/plugin-react` | JSX + Fast Refresh (Oxc-based on Vite 8) |
| `@cloudflare/vite-plugin` | needed by `cf` (it installs the plugin on init/deploy). Confirmed in the WS0 spike |
| `cf` | Cloudflare CLI (ADR-011). A global or local install, per the spike |
| `typescript` | editor language service. `vp check` does the type checking |
| CSS Modules typing: `lightningcss` **1.33.0** (exact, the version Vite resolves), used by the in-repo generator `scripts/css-module-types.ts` | typed class names (ADR-014). The WS0-10 spike chose it over `vite-css-modules` |
| `marked` | change-log Markdown at **build time only** (server bundle). Frontmatter is flat `key: value`, parsed by about 20 lines of typed code (no `yaml`) |
| `@playwright/test`, `@axe-core/playwright`, Vitest browser provider, `vitest-browser-react` | tests |
| `fflate` | **tests only:** reading generated zips back in E2E assertions |
| `moment` | **tests only**, frozen legacy oracle, removed at G4 |
| `@lhci/cli` | Lighthouse CI |

## 7. Watch list (revisit after launch)

- **Temporal in Safari** → swap `CalendarDate` for `Temporal.PlainDate`.
- **`cf` reaching GA** → drop any Wrangler fallback the spike needed.
- **Local Font Access API** (`queryLocalFonts`, Chromium only, permission prompt) → an optional "find all my fonts" button.
- **Cloudflare Zaraz** for GA4 → removes gtag.js from the client.
- **OffscreenCanvas in a Worker** for generation (ADR-007 deferred item).
