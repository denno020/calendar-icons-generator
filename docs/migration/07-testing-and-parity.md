# 07 — Testing and Parity Strategy

The migration succeeds if, for every design users already have (in shared URLs and in their localStorage), the new app
produces **the same pixels and the same zip**, except for the listed [FIX]es. Everything below serves that goal.

## 1. Layers and tools

| Layer | Tool | Runs | Owner |
|---|---|---|---|
| Unit (domain, stores, codec, zip naming, scripts) | `vp test`, project `unit` (Node) | every PR | WS1/WS2 |
| Canvas parity vs legacy oracle | `vp test`, project `browser` (Vitest browser mode, Playwright Chromium) | every PR | WS1 |
| Format parity vs moment (oracle only) | `vp test`, project `browser` (`tests/legacy-oracle/`) | every PR (tiers A/B), nightly (all) | WS1 |
| Component behaviour | `vp test`, project `browser` (+ `vitest-browser-react` or equivalent) | every PR | WS3/WS5 |
| Build output and SEO | Node test over the build output (ADR-011) after `vp build` | every PR | WS4 |
| E2E user flows | Playwright (`pnpm e2e`) against `vp preview`; later against staging | every PR (smoke), nightly (full), pre-cutover (staging) | WS6 |
| Feature coverage and resemblance vs legacy captures (11) | Playwright project `resemblance` (inventory + layout), plus the side-by-side report | PRs (states touched), nightly (all), G2, G3 (staging) | WS6 + UI streams |
| Accessibility | `@axe-core/playwright` inside E2E | nightly + G3 | WS6 |
| Performance | Lighthouse CI + bundle-size check | every PR (size), G3 (Lighthouse) | WS6 |

## 2. The legacy oracle (`tests/legacy-oracle/`)

- `CanvasPainter.legacy.js` is a **byte-for-byte copy** of legacy `src/utilities/CanvasPainter.js`, with only the import path changed. Its
  moment import resolves to the dev-dependency `moment/min/moment-with-locales`. Never edit it except to update the import.
  It imports legacy `displayDefaults`, which is copied verbatim alongside as `displayDefaults.legacy.js`. `legacy-painter.test.ts` (WS0-14)
  fails if the painter drifts from the legacy file (a SHA-256 of the file with its original import restored).
- `legacy-options.js` replicates legacy **hydration plus option building**. It takes a raw query record and produces the painter options
  the legacy app would have produced: migrations (02 §8), the `parseFloat || default` rules, the **percent→factor effect** (02 §2), and the
  `borderRadius === 20 → 0` mapping. It's ported from `useStore` talons, `DateIcon` and `useGenerate` with no logic changes.
- `oracle.ts` exposes `renderLegacy(query, spec, size, locale) → ImageData` and `renderNew(query, spec, size, locale) → ImageData`.
  `renderNew` goes through the **real** `decodeDesign → toPainterOptions → paintIcon`.
- **Approved deviations are input transforms**, not tolerance. For a fixture affected by a [FIX], the oracle is fed the
  transformed input that makes legacy produce the fixed output:
  - Q1 (outline off): oracle input `outlineWidth = 0` when `isOutlineActive = false`.
  - Q4 (minimal in months): oracle input `headerLabelFormat = 'full'`.
  - Q17 (fractional radius): the oracle's `parseInt` is swapped for `parseFloat` for that fixture only.

  That way the oracle stays verbatim and every deviation is explicit and reviewable.
- **moment's scope:** it's a devDependency used **only** here, and the architecture check bans it from `src/`. The oracle and moment are
  deleted together at G4.
- **Decided (OQ-11):** moment stays as this test-only devDependency. The goldens alternative (capturing outputs once from the legacy app) isn't used.

## 3. Canvas parity matrix

**Comparison:** `getImageData` RGBA buffers, **exact equality** (tolerance 0). On failure, write `expected.png`, `actual.png` and
`diff.png` to `tests/__artifacts__/` and upload them from CI.

| Dimension | Values |
|---|---|
| Designs (`tests/fixtures/designs.ts`) | default · outline off (w=0.5) · outline off (w=5, Q1) · outline on w=5 · header off + label on · header off + label off · radius 3.6 · radius 20 · radius 7.5 · date size 1% / 100% · header height 1% / 100% · label size 1% / 100% · months style · labelType months · `minimal` · `ordinal` · 8-digit hex colours · serif / monospace fonts |
| Specs | 2026-01-01 · 2026-02-28 · **2028-02-29** · 2026-12-31 · month Jan / Dec · blank weekday Sun / Sat · blank month Jan |
| Sizes | 90 (previews) · **280** (export) · 400 · 333 (odd) |
| Locales (pixel) | `en` only. The painter draws whatever strings the formatter returns, so **en pixel parity + §4 string parity** together cover every locale. Accepted CLDR name differences (ADR-005) would otherwise show up as false pixel failures |
| Browsers | Chromium (**required**, every PR). Firefox and WebKit (nightly, informational: legacy and new must match *within* each browser) |

Use only generic font families in pixel fixtures, so that oracle and new code resolve identical system fonts on the CI image.

## 4. Format parity (differential against moment)

`tests/legacy-oracle/format-parity.test.ts` runs in the **browser** project (Chromium), because Node ships its own ICU/CLDR
version, which can differ from the browsers'. It lives beside the oracle because it imports moment, which `src/` may never import, not even in a test
(lint and `check-architecture`, WS0-15). Pinned diffs must come from the engine users actually run. It loops over:

```
for locale of supportedLocales                 // the 435 legacy codes, normalised
  for date of [every day of 2026 and 2028-02-29]
    headerLabel full/mid/minimal × {dates+days, dates+months, months}
    dateText full/minimal/ordinal × {dates, months}
    monthFolder, weekdayName
  expect(newFormatter(...)).toBe(moment(date).locale(legacyCode).format(token))
```

The new formatter is **Intl + `locale-rules.ts`**, with no date library (ADR-005, 09 §4). The parity rules are tiered:

| Tier | Locales | Must match moment exactly | Allowed to differ (pinned with a `reason`) |
|---|---|---|---|
| **A** | `en`, `en-GB`, `en-AU`, `en-US` | **everything** | nothing |
| **B** (priority) | `es`, `fr`, `de`, `it`, `pt`, `pt-BR`, `nl`, `sv`, `da`, `nb`, `fi`, `pl`, `ru`, `uk`, `cs`, `tr`, `ja`, `ko`, `zh-CN`, `zh-TW` | `dd` (two-letter weekday), ordinals `Do`/`Mo`, numbers `DD`/`D`/`MM`/`M` | CLDR **name** differences (e.g. es `lun.` → `lun`): CLDR wins. A **deliberate** `dd`/ordinal correction where moment was wrong |
| **C** | all other legacy codes | nothing | anything. Reported nightly to `tests/__artifacts__/format-diffs.json` |

- Tier B is a guess at the user base, because GA collected nothing after 2023. Revise it once GA4 data exists.
- **Improvements are welcome, but pinned (ADR-005).** `tests/fixtures/accepted-format-diffs.json` records each `{ locale, token, moment, intl, reason }`.
  The integrator reviews them in the PR, with no per-diff sign-off from you. The test fails on any *new* diff in tiers A/B, or if an accepted diff changes (for example when a browser's CLDR updates). That
  keeps Intl drift visible.
- Tier C codes that moment didn't actually support (moment silently fell back to English) are excluded. For those, the new output is native-language, which is an improvement.

## 5. Design codec fixtures (`tests/fixtures/legacy-urls.ts`)

Each fixture has `{ name, href, expectedDesign, expectedWarnings, expectedPainterOptions(280) }`, and each one is run through
`decodeDesign` **and** through the oracle's `legacy-options.js`. Their painter options must agree, except for the documented [FIX]es.

| # | Fixture | Expectation |
|---|---|---|
| F1 | v1.2.1 link with all 22 keys (default design) | equals `DEFAULT_DESIGN`. `headerLabelFontSize` = **5.56** |
| F2 | v1.1.0 link (`dayOfWeekFormat=mid`, `isDayOfWeekActive=false`, `dayOfWeekColor`, `dayOfWeekFont`, no `headerLabelType`) | keys migrated, `type: 'days'` |
| F3 | v1.0.1 link (`dateFormat=DD`, `dayOfWeekFormat=ddd`) | `full` / `mid` |
| F4 | `isHeaderActive=false&isOutlineActive=0` | header **off**, outline **on** (Q11 preserved) |
| F5 | `dateFontSizePercentage=0` (no `v`) | 50 (Q11 preserved). With `v=2`: 0 |
| F6 | `borderRadius=7.5` | 7.5 (Q17 fix) |
| F7 | `backgroundColor=%23FF000080` | 8-digit hex accepted |
| F8 | `dateFormat=weird` | `full` + warning (Q12) |
| F9 | `dateFontSizeFactor=4`, no percentage | percent 25 (§2 fix) |
| F10 | the same link on `/use` and `/use/` | identical |
| F11 | `designStyle=months&headerLabelFormat=minimal` | normalised to `full` (Q4) |
| F12 | `dateFont=Comic+Sans+MS` and `dateFont=Comic%20Sans%20MS`, plus unknown keys | font decoded, unknown keys ignored |
| F13 | **Real links harvested from r/CalendarIcons posts** (aim for ≥ 10) | each must decode and pixel-match the oracle |

There's also a **round-trip property test** (fast-check or hand-rolled generators): `decode(encode(d)) ≡ d` for random valid designs.

## 6. Store and platform tests

- Stores: reset between tests (Zustand testing guide pattern), test actions and selectors, and check that `setPart` runs `normalizeDesign`.
- Storage adapter: seed the legacy formats (`systemFonts`, `customFonts`, `isDarkMode='true'`, `preferredLocale='en_AU'`), then read, write, and assert that
  the **legacy app could still read what we wrote**.
- Font detection: a fake `FontDetector` for unit tests. In browser mode, `isInstalled('sans-serif')` and a known-missing font. Chunking yields to the event loop.
- Clipboard: success path, plus the failure path (rejected promise → error toast showing the URL). There's no `execCommand` fallback (09 §2).
- CalendarDate: run the date suites under `TZ=America/Los_Angeles`, `TZ=Pacific/Kiritimati` and `TZ=Australia/Adelaide` (DST edges), and require identical results.

## 7. Component tests (browser mode)

- Shared composites (WS3): keyboard operation, `aria-*` labels, controlled-value behaviour, ColorField preview/commit/cancel semantics, an
  inverted ValueSlider, FontCombobox search and separator (Q10).
- Feature sections (WS5b): changing each control updates the expected design field. Toggled-off sections hide their controls (02 §11).

## 8. E2E flows (`tests/e2e/`)

| # | Flow | Key assertions |
|---|---|---|
| E1 | Landing with **JavaScript disabled** | h1, all section headings, CTA links to `/use/` present in the HTML |
| E2 | Landing hydrated | no console errors or hydration warnings. CTA click fires `track('start_designing')` (test adapter) |
| E3 | `/updates/` and one post | **no script requests**. Back link works. Title and meta are correct |
| E4 | Redirects (local Cloudflare runtime via the Vite plugin / `cf`, plus staging) | `/change_log/` and `/change_log/<slug>/` return **301** to `/updates/…` |
| E5 | Designer first load | canvas not blank, favicon replaced, **interactive before font detection finishes** |
| E6 | Edit → Share → reload | clipboard URL contains `v=2` plus all legacy keys. After reload the canvas pixels are identical |
| E7 | Legacy URL fixtures F1–F13 | the canvas matches the oracle rendered in-page |
| E8 | Generate: dates 2026 | 365 PNGs in 12 folders `01 January`…`12 December`, files named `2026-MM-DD.png`, zip `2026.zip` |
| E9 | Generate: dates 2028 + blanks | 366 + 7 in `Blanks/` (`Sunday.png`…) |
| E10 | Generate: months + blanks, labelType months + blanks | 12 at the root + 12 in `Blanks/` · 365 + 12 blank months |
| E11 | Locale `fr` | header shows `lundi`. Zip folder is `01 janvier` |
| E12 | Theme | toggle persists via `isDarkMode`. Light on a dark OS persists (Q7) |
| E13 | Fonts | add installed / add missing (inline error, no `alert`) / remove. Persists across reload |
| E14 | Missing font in a shared link | falls back to `sans-serif` with a warning toast |
| E15 | Seeded legacy localStorage | `en_AU`, custom fonts and dark mode are all honoured |
| E16 | **Legacy SW kill switch** | pre-register a fake SW at the legacy path → load the site → it unregisters and caches are cleared |
| E17 | Generation responsiveness | progress updates, no long task > 200 ms, Cancel works |
| E18 | Designer walk-through (assembled app) | operating each control from the WS5b checklist changes its design field, repaints the canvas and updates the favicon. "Switch to Months/Dates" swaps the panel titles and the generate options |
| E19 | Success dialog | the copy text, and Copy URL for Design → clipboard + toast. Join Community and PayPal have the 02 §11 hrefs and send their analytics events |
| E20 | Signup (WS4-07) | stubbed Mailchimp success and failure show their inline messages, and analytics events are sent. Without JS, it's a link to `/use/` |
| E21 | Ad slots | the landing, canvas and sidebar slots render with the 02 §13 client and slot IDs and reserved sizes (the ad script is blocked) |
| E22 | Resemblance (11 §4) | per state, every legacy text, control and link is present (or listed as an accepted diff). Region boxes are within ±16 px. The panel and section order matches legacy |
| E23 | Legacy zip equivalence (nightly) | the three zips harvested from legacy (11 §3.3) match the new app's: same entry names, same decoded-pixel hashes |

Zip assertions use a helper that unzips the download (`fflate`, a **test-only** dependency, because `client-zip` only writes) and compares it with
`tests/fixtures/expected-zip-manifests/*.json`. Where legacy produces the right output, these manifests are **derived from the zips harvested
from legacy** (11 §3.3), not written by hand. Hand-written manifests are only for cases legacy gets wrong ([FIX] Q5). It also checks that entry names are UTF-8 (e.g. `01 janvier`, `Mittwoch.png`, `01 一月`)
and that the entries are STORE, matching legacy.

## 9. Build-output and SEO assertions (WS4)

After `vp build`, a Node test checks the build output (`BUILD_ASSETS_DIR` from `scripts/build-output.ts`, ADR-011):
- `index.html`, `use/index.html`, `updates/index.html` and 8 × `updates/<slug>/index.html` exist.
- Each has a non-empty `<title>`, meta description, `rel=canonical`, OG tags and exactly one `<h1>`.
- Landing HTML contains the hero copy and all section headings, so the content really is in the document.
- Updates pages contain **no** `<script type="module">`.
- `sitemap.xml` lists every manifest route with absolute `https://calendariconsgenerator.app/...` URLs. `robots.txt` references it.
- `ads.txt` matches 02 §13. `_redirects` contains the change-log rules. `service-worker.js` is the kill switch.
- No `localhost` URLs and no unreplaced `<!--app-*-->` markers.
- The CSS-module class names in prerendered HTML match the hydrated client render: the landing page is loaded in Playwright, and the test fails on any
  hydration warning.
- No third-party font requests (Montserrat is self-hosted and preloaded). No `moment`, `jszip` or other banned package appears in any chunk (a string scan of `dist/`).

## 10. Budgets

| Metric | Budget |
|---|---|
| Landing JS (gzip, total) | ≤ 100 KB |
| Updates pages JS | 0 KB |
| Designer initial JS (gzip) | ≤ 200 KB. `client-zip` and the dialogs (Generate, Success, Fonts, Locale) are **lazy-loaded**. `motion` is not in the initial bundle |
| Landing LCP (Lighthouse mobile) | ≤ 2.0 s. CLS < 0.05 |
| Generate 366 icons @ 280px | ≤ the legacy baseline on the same machine (WS6 records it in G0). No long task > 200 ms |
| First-visit designer | interactive ≤ 1 s after load, with font detection in the background |
| Lighthouse (landing) | ≥ 95 for Performance, Accessibility, Best Practices and SEO |
