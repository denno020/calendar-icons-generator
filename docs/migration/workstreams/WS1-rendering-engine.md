# WS1 — Rendering Engine · Phase 1 · Parallel · Size L · **Critical path**

**Goal:** a React-free engine, with no date or zip *heavyweights*, that turns a `Design` into pixels and a zip **identical to legacy**
(02 §3–§7) apart from the listed [FIX]es. It must be provably identical, via the oracle.

**Owned paths:** `src/domain/calendar/**`, `src/domain/format/**`, `src/render/**`, `tests/legacy-oracle/**` (except the verbatim
`CanvasPainter.legacy.js`, which must not change).
**Consumes:** `Design`, `DEFAULT_DESIGN` (WS0), `decodeDesign` (WS2; use the stub until it merges).
**Consumed by:** WS2 (`generatePack` in the generation store), WS5a (canvas), WS5c (generate), WS6 (zip E2E).
**Allowed packages:** none in `domain/`. In `render/`, only `client-zip` (dynamic import). moment appears **only** in `tests/legacy-oracle/`.

Start **WS1-02/03 (formatter + locale rules) on day one**. It's the longest pole.

## Tasks

| ID | Task | Acceptance |
|---|---|---|
| WS1-01 | `domain/calendar/calendar-date.ts`: `CalendarDate` with `addDays`, `addMonths`, `dayOfWeek`, `isLeapYear`, `toIsoDate`, `toUtcInstant`, all **`Date.UTC` maths and no string parsing**. Keep the API close to `Temporal.PlainDate`. `icon-sets.ts`: `iconSetFor` and `previewSetFor` per 02 §6, with the Q5 fix | Unit tests: 365/366/12/7/12 counts, blank ranges, the preview strip. **The same results under the TZ matrix in 07 §6** |
| WS1-02 | `domain/format/formatter.ts`: `createFormatter(locale)` (sync, cached). Names via `Intl.DateTimeFormat(..., { timeZone: 'UTC' })` over `toUtcInstant`. Numbers via `Intl.NumberFormat({ minimumIntegerDigits, useGrouping: false })`. `headerLabel`, `dateText`, `monthFolder`, `weekdayName` per 02 §5/§7 | Tier A (en*) is exact against moment for every token (07 §4) |
| WS1-03 | `domain/format/locale-rules.ts` (types, default strategy, and a registry with **all** tier-B locales pre-registered) plus one `domain/format/locales/<lang>.ts` per locale. Build the framework, `en` and `fr` first as the pattern. The remaining locales are independent files, so they can be done in sequence or split across Opus subagents (10 §2): typed, hand-curated rules for the **tier B** locales. (1) `weekdayMin`: a default strategy (Intl short, trailing `.` stripped, first 2 graphemes via `Intl.Segmenter`) with per-language overrides (`'narrow'` or an explicit 7-item list). (2) `ordinal(n, unit: 'day' \| 'month')`: `Intl.PluralRules({ type: 'ordinal' })` for English, plus per-language functions (09 §4). The fallback is the plain number. Seeded from moment's MIT locale data (attribution comment), never by importing moment | Tier B is exact for `dd`, ordinals and numbers. Every difference from moment (CLDR names, and any deliberate `dd`/ordinal correction) is pinned in `accepted-format-diffs.json` with a `reason` and summarised in the PR. The integrator reviews it (ADR-005: improvements welcome) |
| WS1-04 | `domain/format/locale.ts`: `normalizeLocale` (`en_AU`→`en-AU`, `zh_Hant_TW`→`zh-Hant-TW`, invalid → `en`, via `Intl.getCanonicalLocales`) and `supportedLocales()` (`supportedLocalesOf` + `Intl.DisplayNames`, deduped, sorted by label). Each entry has a **native label** (`DisplayNames` in that locale) and an **English label** (L3) | Tests over all 435 legacy codes. `de-AT` → `Deutsch (Österreich)` / `German (Austria)` |
| WS1-05 | `render/painter/round-rect.ts` + `paint-icon.ts`: an exact port of 02 §4 over `Canvas2DLike`. Hand-rolled quadratic corners. Text from the formatter | Line-by-line review against legacy |
| WS1-06 | `render/painter/painter-options.ts`: `toPainterOptions(design, size)` with percent→factor `parseFloat((100/p).toFixed(2))`, radius `20 → 0`, and the **Q1 fix** (`outlineWidth = 0` when the outline is off) | Unit tests, including the 5.56 default and the Infinity factor at 0% |
| WS1-07 | **Oracle parity suite** (07 §2–§3): `oracle.ts` + `legacy-options.js`, the full `en` fixture matrix, artifacts on failure | **0-pixel diff** in Chromium. Deviations exist only as oracle input transforms |
| WS1-08 | **Format differential suite** (07 §4): tiers A/B on every PR, C nightly, with the accepted-diff pinning | Green. A new diff fails the test |
| WS1-09 | `render/painter/canvas-setup.ts`: `prepareCanvas(canvas, cssSize, dpr)` for previews (Q6). Export always uses `dpr = 1` | A preview at dpr 2 is crisp. Export pixels are unchanged |
| WS1-10 | `render/zip-names.ts`: folder and file naming (02 §7) via the formatter, with blank-month vs blank-weekday logic | Manifest tests for E8–E11, including `fr`/`de`/`ja` names |
| WS1-11 | `render/generate-pack.ts`: lazy `import('client-zip')`. One reusable canvas. An **async generator** yielding `{ name, input: Blob, lastModified }` from `toBlob`. Progress, yield every 16 icons (`yieldToMain` from `@/utils/yield-to-main`, seeded by WS0), `AbortSignal`, timings. Returns `downloadZip(files).blob()` | A browser test: 366 icons, monotonic progress, abort within one batch, UTF-8 names, STORE entries (read back with `fflate` in the test) |
| WS1-12 | `render/download.ts`: object URL + `<a download>`, revoked after the click | E2E covers Chromium, Firefox and WebKit |
| WS1-13 | Record generation timing against the WS6 legacy baseline | It's in Handoff. Must be ≤ baseline |

## Notes and pitfalls
- **Never** use `ctx.roundRect`, `new Date('YYYY-MM-DD')`, local-time `Date` getters for calendar maths, or a global locale.
- Format with `timeZone: 'UTC'` **and** build instants with `Date.UTC`. If you mix local and UTC, days shift at DST or date-line boundaries.
- `Intl.DateTimeFormat(…, { day: 'numeric' })` in ja/zh/ko appends `日`/`일`. That's wrong for `D`/`DD` (use `NumberFormat`) but useful as a cross-check for ordinals.
- The header label uses `C` (full size). The date uses `s` (inner size) with x-centre `s/2`. These are Q2/Q3, **[PRESERVE]**d.
- `minimal` always renders `dd` at painter level. Q4 is fixed upstream in `normalizeDesign` (WS2).
- `client-zip` is STORE-only, which is intended: legacy JSZip also stored the PNGs uncompressed.

## Status & Handoff (owned by WS1)
- **Inbox:** (Integrator, WS0-12/14) Contracts and stubs: 04 §3.7. The oracle is bootstrapped in `tests/legacy-oracle/`: the verbatim `CanvasPainter.legacy.js` + `displayDefaults.legacy.js`, hand-written `.d.ts` files, and `legacy-painter.test.ts` (keep its verbatim check). Create moments from `moment/min/moment-with-locales.min`, the build the painter uses. `yieldToMain` is real (`@/utils/yield-to-main`). `GenerateResult`/`GeneratePack` and `DownloadBlob` are in `src/render/types.ts`.
- **State:** not started
- **Done:** —
- **Accepted format diffs (summary):** —
- **Deviations:** —
- **Requests:** —
- **Follow-ups:** —
