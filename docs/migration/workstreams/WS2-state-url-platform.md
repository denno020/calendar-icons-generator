# WS2 — State, URL Codec and Platform · Phase 1 · Parallel · Size L

**Goal:** every piece of state and every browser side effect, typed and tested: the design codec with legacy migrations,
four Zustand stores, persistence that's compatible with the legacy localStorage formats, font detection, clipboard,
analytics, error reporting, favicon, theme and ads loading.

**Owned paths:** `src/domain/design/**` (except `types.ts`), `src/store/**` (except `types.ts`), `src/platform/**` (except `types.ts`).
**Consumes:** contracts (WS0), `normalizeLocale`, `createFormatter` and `supportedLocales` (WS1; use the stubs until they merge), `generatePack` (WS1; stub).
**Allowed packages:** `zustand` in `store/`. **No schema library** (ADR-006). `@sentry/browser` only behind a dynamic import (if OQ-7 = Sentry).
**Consumed by:** WS5 (all features), WS4 (analytics, ads).

## Tasks

| ID | Task | Acceptance |
|---|---|---|
| WS2-01 | `design/field-decoders.ts`: small typed decoders (`bool` with the legacy `!== 'false'` rule, `num({ min, max, fallback, int? })` with the `parseFloat \|\| default` rule, `enumOf`, `hex` (3/4/6/8 digits), `font`). **Hand-written, no schema library.** `constraints.ts` `normalizeDesign` (Q4: `minimal` only for dates+days) | Exhaustive unit tests per decoder, including the Q11/Q17 edge cases |
| WS2-02 | `design/migrations.ts`: pure, **non-mutating** versions of the two legacy migrations, applied in order to a raw record | F2 and F3 migrate correctly |
| WS2-03 | `design/codec.ts`: `decodeLegacy` (exact §1 rules: `!== 'false'` booleans, `parseFloat \|\| default`, Q17 `parseFloat` radius, percent-wins with the factor-only fallback), `decodeV2` (0 is a real value), `decodeDesign` dispatch on `v`, and `encodeDesign` (`v=2` plus **all legacy keys in legacy order**, factors included). Never throws: returns warnings | Fixtures **F1–F12** pass. Round-trip property test passes |
| WS2-04 | `platform/storage`: a `KeyValueStorage` over `localStorage` (with an in-memory fallback when storage throws, e.g. Safari private mode), plus typed accessors for the 4 legacy keys. They read the legacy formats and **write the legacy formats** (`isDarkMode`: `'true'`/`'false'` per Q7) | The seeded-legacy round-trip test proves legacy could still read what we write |
| WS2-05 | `store/preferences/usePreferencesStore.ts`: `theme` (`light`/`dark`/`system`), `locale` (normalised), persistence through a `subscribe` to the storage accessors. **First-visit locale (L4, ADR-005):** a stored `preferredLocale` wins; otherwise the best match across **all** of `navigator.languages` via `Intl.DateTimeFormat.supportedLocalesOf`, else `en` (legacy only tried the first entry) | Unit tests, including `navigator.languages = ['xx', 'de-AT', 'en']` → `de-AT` |
| WS2-06 | `store/design/useDesignStore.ts`: `setPart` (applies `normalizeDesign`), `setStyle`, `toggleStyle`, `hydrate`, `reset`, plus `selectors.ts` | Unit tests. Immutable updates keep unchanged parts referentially equal |
| WS2-07 | `platform/font-detection`: same algorithm as legacy `detect-font` (compare against `monospace`/`sans-serif`/`serif`, using the `mmmmmmmmmmlli` string at 72px), but measured with **canvas `measureText`** on an `OffscreenCanvas` (no DOM layout). `font-candidates.ts` holds the 1,766 names verbatim. `detectAll` is chunked (about 100 per chunk), yields between chunks, and takes an `AbortSignal` | Browser test: `sans-serif` is detected, a fake font isn't, no chunk takes > 50 ms, and **the detected set equals the DOM-method result** on the CI image (a one-off comparison test) |
| WS2-08 | `store/fonts/useFontsStore.ts`: `addCustomFont` returns `ok \| not-installed \| duplicate \| empty` (no `alert`), `removeCustomFont`, `detectSystemFonts` (records `timing('detect_fonts_duration')`), memoised `selectAvailableFonts` | Unit tests |
| WS2-09 | `store/generation/useGenerationStore.ts`: year validation (1000–9999, Q13), `includeBlanks`, `start` (calls `generatePack`, tracks status, progress and errors, fires analytics), `cancel`, `acknowledge` | Unit tests with a fake `generatePack` |
| WS2-10 | `platform/clipboard`: `navigator.clipboard.writeText` only (no `execCommand` fallback, 09 §2). It rejects with a typed error so the UI can show the URL for a manual copy | Success and failure paths tested |
| WS2-11 | `platform/analytics`: a typed `EventName → EventParams` map from 02 §13, renamed to GA4 snake_case (`start_designing`, `use_app`, `get_started`, `signup_attempted`, `signup_completed`, `visit_community`, `icons_generated` (with the customisation summary as params), `custom_font_added`, `colour_changed`, `paypal_clicked`), plus `timing()`. Adapters: `ga4` (reads `VITE_GA4_ID`, the **existing GA4 property's** `G-` ID), `console`, `noop`. Choose the adapter by hostname or env | A typed call with wrong params fails type-check (test via `@ts-expect-error`) |
| WS2-12 | `platform/errors`: `ErrorReporter` port, a lazy Sentry adapter (`VITE_SENTRY_DSN`), and noop. `platform/favicon`: typed `canvasToFavicon`. `platform/theme`: `applyTheme(pref)` with a `matchMedia` listener for `system` | Unit and browser tests |
| WS2-13 | `platform/ads`: `loadAdSense(client)` (idempotent script injection) and `pushSlot(el)`. Consent comes from **AdSense Privacy & messaging** (Google CMP, configured in the AdSense console), so there's no CMP library | Adds the script once. `push` is called per mount |
| WS2-14 | `platform/mailchimp`: a typed `subscribe(email)` JSONP helper. It keeps the legacy endpoint, audience, hidden group and honeypot (02 §13), with `encodeURIComponent` on the email, a unique callback name per call, a timeout, script cleanup, and `{ ok } \| { ok: false, message }` results. Fires `signup_attempted` / `signup_completed` | A browser test with a stubbed script response covers success, Mailchimp error and timeout |

## Notes and pitfalls
- Initial hydration happens **before the first render**. Export `createInitialState({ search, storage })` helpers so the
  designer bootstrap (WS5a) can call `useDesignStore.setState(...)` synchronously.
- Don't store `availableFonts`, factors or anything else derived.
- Store hooks and helpers use **named exports**, one file per store hook, and **no `index.ts`** in `store/` or `platform/`. Consumers import
  the file (`@/store/design/useDesignStore`, `@/platform/clipboard/clipboard`) (ADR-008). Derive it in selectors or `toPainterOptions`.
- Follow the Zustand testing guide's store-reset pattern, so tests don't leak state.

## Status & Handoff (owned by WS2)
- **Inbox:** (Integrator, WS0-12) The contracts and stubs are in place; the module map is 04 §3.7. Two seams to know: `store/` may not import `render/` code (04 §2), so the generation store takes `generatePack`/`downloadBlob` through `provideGenerationRuntime` (`GenerationRuntime` in `store/generation/types.ts`), which WS5a's bootstrap calls; and `ThemePreference` lives in `platform/theme/types.ts`. The stubs and in-memory adapters under your paths are yours to replace or keep.
- **State:** not started
- **Done:** —
- **Deviations:** —
- **Requests:** —
- **Follow-ups:** —
