# 02 — Legacy Behaviour Spec (the contract the port must honour)

This file is the **single source of truth** for what the production app does today. Every
workstream implements against this document instead of re-reading the legacy code.

- Legacy source: `/Users/denno/Developer/Code/calendar-icons-generator-nextjs` (branch `dev`, v1.2.1)
- The legacy repo's `.analysis/*.md` files were AI-generated and contain inaccuracies. One example:
  they reference `src/store/slices/*.ts`, which only exist in the new repo. **This file supersedes them.**
- Each quirk is tagged **[PRESERVE]**, **[FIX]** or **[DECIDE]**. §14 summarises them. A [FIX] changes
  output relative to production, so each one needs its own golden-image update and a changelog line.

---

## 1. Design model (the shareable state)

A *design* is everything that appears in the Shareable URL. Legacy keeps it flat. The URL keys below are
the wire format and **must not change**: existing shared links depend on them.

| URL key | Type | Default | UI range / options | Notes |
|---|---|---|---|---|
| `designStyle` | `'dates' \| 'months'` | `dates` | toggle button | Months = 12 icons, one per month |
| `backgroundColor` | hex | `#FFFFFF` | colour picker | |
| `borderRadius` | number (divisor) | `15` | slider 3.6 – 20, step 0.1, **inverted** | Radius px = `size / borderRadius`. The value `20` is special-cased to **0** (square corners). Decoded with `parseInt` (Q17) |
| `isHeaderActive` | bool | `true` | switch | |
| `headerColor` | hex | `#000000` | colour picker | |
| `headerHeightPercentage` | number | `25` | slider 0 – 100 | Source of truth (see §2) |
| `headerHeightFactor` | number | `4` | — (derived) | Written to the URL. Effectively ignored on read (see §2) |
| `headerLabelType` | `'days' \| 'months'` | `days` | radio (dates style only) | Header shows weekday name or month name |
| `isHeaderLabelActive` | bool | `true` | switch | |
| `headerLabelColor` | hex | `#FFFFFF` | colour picker | |
| `headerLabelFormat` | `'full' \| 'mid' \| 'minimal'` | `full` | radio | `minimal` only offered for dates + days |
| `headerLabelFont` | string | `sans-serif` | font select | |
| `headerLabelFontSizePercentage` | number | `18` | slider 1 – 100 | Source of truth |
| `headerLabelFontSizeFactor` | number | `5.5` | — (derived) | See the §2 gotcha |
| `dateColor` | hex | `#000000` | colour picker | |
| `dateFormat` | `'full' \| 'minimal' \| 'ordinal'` | `full` | radio `01` / `1` / `1st` | |
| `dateFont` | string | `sans-serif` | font select | |
| `dateFontSizePercentage` | number | `50` | slider 0 – 100 | Source of truth |
| `dateFontSizeFactor` | number | `2` | — (derived) | |
| `isOutlineActive` | bool | `true` | switch | |
| `outlineColor` | hex | `#000000` | colour picker | |
| `outlineWidth` | number (% of size) | `0.5` | slider 0.5 – 5, step 0.1 | Legacy keeps it as a **string** when it comes from the URL. JS coercion makes this work |

Not part of the URL (session or generation state): `displayCalendarYear` (default: current year),
`includeEmptyDays` (default `false`), `locale` (a persisted preference, see §9).

**Colours.** Pickr emits `toHEXA().toString()`, which gives `#RRGGBB`, or `#RRGGBBAA` when alpha < 1. Alpha
can only be set by typing into the input. The parser must accept 3/4/6/8-digit hex. Case is not significant.

**Booleans.** These are read as `value !== 'false'` when the key is present, and fall back to the default
when it is absent. So `?isHeaderActive=0` means **true**. [PRESERVE]: the codec must match exactly.

**Numbers.** Read with `parseFloat` (or `parseInt` for `borderRadius` and `headerLabelFontSizePercentage`), using
`|| default`. As a result, **`0` from the URL falls back to the default** (for example
`dateFontSizePercentage=0` becomes 50). [PRESERVE] for decoding legacy URLs. New URLs never contain an
unintended 0, because the slider minimum is 1 for label size. Date size and header height can reach 0 in the UI,
but they then round-trip to the default. [DECIDE]: the new codec should treat `0` as a real value for URLs
it writes itself (`v=2`, see §8).

## 2. Percent ↔ factor (the most important rendering gotcha)

The UI stores **percentages**. The painter consumes **factors**. Conversion (legacy `handleChangeFactorValue`):

```
factor = parseFloat((100 / percentage).toFixed(2))     // percentage 0 ⇒ Infinity
```

Each panel runs `useEffect(() => setFactor(convert(percentage)), [percentage])` **on mount**. Two things follow:

1. The percentage always wins, and any factor present in the URL is overwritten immediately.
2. The *effective* defaults are therefore `headerHeight = 4`, `dateFontSize = 2` and
   **`headerLabelFontSize = 5.56` (100/18), not the 5.5 in `displayDefaults`**. Golden images must use 5.56.

[FIX (safe)]: if a URL has a factor but **no** percentage (a hand-edited or very old link), derive
`percentage = 100 / factor` rather than discarding the factor. Every URL legacy produced contains both, so this changes nothing for real links.

## 3. Painter options (what the renderer receives)

These are built in `DateIcon` (preview) and `useGenerate` (export) from the design:

```
size                  preview: measured px | previews strip: 90 | export: 280
headerHeight          = headerHeightFactor
headerLabelFontSize   = headerLabelFontSizeFactor
dateFontSize          = dateFontSizeFactor
borderRadius          = borderRadius === 20 ? 0 : borderRadius   (parseInt(...) === 20 in DateIcon)
designStyle, headerLabelType, colours, fonts, formats, is*Active, outlineWidth  (pass-through)
skipDate              = true only for blank icons
```

## 4. Rendering algorithm (exact maths, `CanvasPainter.js`)

Let `C` be the canvas size in px (`options.size` on input).

```
O  = C * outlineWidth / 100                 // computed ALWAYS, even when the outline is off  ← quirk Q1
s  = C - (isOutlineActive ? O : 0)          // "inner" size (legacy reassigns options.size = s)
R  = borderRadius ? s / borderRadius : 0    // corner radius

clearRect(0, 0, canvas.width, canvas.height)
Background   fill  roundRect(x=O/2, y=O/2, w=s, h=s, r=R)                         colour = backgroundColor
Header       fill  roundRect(O/2, O/2, s, s/headerHeight, tl=tr=R, bl=br=0)       if isHeaderActive
HeaderLabel  font  = `${C / headerLabelFontSize}px ${headerLabelFont}`             if isHeaderLabelActive
             textAlign=center, textBaseline=middle
             x = C/2
             y = ((C/headerHeight) - O)/2 + O                                      ← uses C, not s (Q2)
Date         (skipped if skipDate)
             font  = `${s / dateFontSize}px ${dateFont}`
             textAlign=center, textBaseline=middle
             hH = (!isHeaderLabelActive && !isHeaderActive) ? 0 : s/headerHeight
             x = s/2                                                               ← not offset by O/2 (Q3)
             y = hH + (s - hH)/2
Outline      stroke roundRect(O/2, O/2, s, s, R), lineWidth = O                    if isOutlineActive
```

`roundRect` is **hand-rolled with `quadraticCurveTo` corners**:

```
moveTo(x+tl, y); lineTo(x+w-tr, y); quadraticCurveTo(x+w, y, x+w, y+tr);
lineTo(x+w, y+h-br); quadraticCurveTo(x+w, y+h, x+w-br, y+h);
lineTo(x+bl, y+h); quadraticCurveTo(x, y+h, x, y+h-bl);
lineTo(x, y+tl); quadraticCurveTo(x, y, x+tl, y); closePath()
```

Do **not** replace this with `ctx.roundRect()`. That uses circular arcs and changes every pixel on the corners. [PRESERVE]

The header label is drawn even when the header band is off, positioned by `headerHeight`. [PRESERVE]
Output is not DPR-scaled: the canvas pixel size equals its CSS size. (Preview only. See Q6.)

## 5. Text formatting (moment.js tokens → required output)

The legacy code uses `moment/min/moment-with-locales`. The global locale is set from the user's preferred locale (§9).

> **Target:** these tokens define *which* text appears where. For English the output must match exactly. For other locales the browser's
> CLDR data wins where it differs from moment, and the localisation improvements L1–L5 in ADR-005 apply (pinned per 07 §4).

| Element | Condition | moment token | en example |
|---|---|---|---|
| Header label `full` | style=dates **and** labelType=days | `dddd` | Monday |
| | otherwise | `MMMM` | January |
| Header label `mid` | dates+days | `ddd` | Mon |
| | otherwise | `MMM` | Jan |
| Header label `minimal` | **always** (even in months style) | `dd` | Mo ← Q4 |
| Date `full` | dates / months | `DD` / `MM` | 05 / 01 |
| Date `minimal` | dates / months | `D` / `M` | 5 / 1 |
| Date `ordinal` | dates / months | `Do` / `Mo` | 5th / 1st |

The Header Label radio **option labels** are rendered from *today's* date in the same formats.

Locale-sensitive outputs that the new formatter must reproduce:
- `dddd`, `ddd`, `MMMM` and `MMM` map to `Intl.DateTimeFormat` `weekday`/`month` `long`/`short`. These are
  close but **not byte-identical** across all locales: punctuation (`Mo.`), casing and genitive month forms can differ.
- `dd` (two-letter weekday) has **no Intl equivalent**. Intl `narrow` gives a single letter.
- `Do`/`Mo` (ordinals) are locale-specific in moment: en `1st`, fr `1er`, de `1.`, es `1º`, ja `1日`,
  nl `1ste`, and so on. Intl has no ordinal *formatter*. `Intl.PluralRules({type:'ordinal'})` only returns a category.

See ADR-005 and `09-library-review.md` §4 for the platform-only replacement (Intl + curated rules, no date library), and
`07-testing-and-parity.md` §4 for the differential test.

## 6. Icon sets

| Set | Rule |
|---|---|
| Dates | Every day from Jan 1 to Dec 31 of `displayCalendarYear` in **local time** (365, or 366 in leap years) |
| Months | The 1st of each month of `displayCalendarYear` (12) |
| Blank days (`includeEmptyDays` with labelType=days and style=dates) | 7 icons for Sun 2019-02-03 … Sat 2019-02-09, `skipDate` |
| Blank months (`includeEmptyDays` with style=months **or** labelType=months) | 12 icons for 2019-01-05 … 2019-12-05, `skipDate` |
| Preview strip (Generate dialog) | dates: every day of the **current** month in `displayCalendarYear`. months: Jan…Dec |
| Main design canvas | Today's date |

The preview-strip loop stops on `iteratingMonth !== currentMonth` (dates) or **`iteratingYear !== currentYear`**
(months). When `displayCalendarYear ≠` the current year, months style shows the wrong number of
icons (1 or 24). That is Q5. [FIX]

Sizes: main canvas = `min(width, height)` of its container minus `2 × 5px` padding, **measured once on mount**
(no resize handling). Previews = 90px. Export = **280px**.

## 7. ZIP output

- File name: `${displayCalendarYear}.zip`. JSZip with `generateAsync({type:'blob'})`, then `FileSaver.saveAs`.
- Each PNG is `canvas.toDataURL('image/png')`, base64-decoded into the zip.
- Folder and file names use the **global moment locale**, so they are localised:

| Icon | Folder | File |
|---|---|---|
| Date icon | `MM MMMM` (e.g. `01 January`) | `YYYY-MM-DD.png` |
| Month icon | *(zip root)* | `MM MMMM.png` (e.g. `02 February.png`) |
| Blank, months-type | `Blanks` | `MM MMMM.png` |
| Blank, days-type | `Blanks` | `dddd.png` (e.g. `Sunday.png`) |

Legacy gets "zip root" by calling `zip.folder(false)`. JSZip 3.2.1 returns `this` for a falsy name (verified in
the vendored source). Dates are re-parsed from `'YYYY-MM-DD'` with `moment(str)`, which means **local time**.
(The Astro WIP's `new Date(str)` parses as UTC, so folder and file names shift by a day for users west of UTC.)

## 8. Shareable URL

**Writing.** Three places write the URL: the *Share* button, *Copy URL for Design* in the success dialog, and the locale change.
Each one does `Router.push({ pathname: '/use', query })` with the 22 keys from §1, copies
`location.origin + asPath` to the clipboard (falling back to `execCommand('copy')`), and shows the success alert
"URL has been copied to clipboard!". Keys are emitted in this order: `isHeaderActive, headerColor,
headerHeightFactor, headerHeightPercentage, dateColor, dateFormat, dateFont, backgroundColor, headerLabelFormat,
headerLabelFont, headerLabelType, isHeaderLabelActive, headerLabelColor, isOutlineActive, outlineColor,
headerLabelFontSizeFactor, dateFontSizeFactor, dateFontSizePercentage, headerLabelFontSizePercentage,
borderRadius, outlineWidth, designStyle`.

**Reading.** On `/use`, the query is read into a plain object and these migrations run **in order**, mutating it:

1. `migrate__1p0p1__1p1p0`: `dateFormat` `DD`→`full`, `D`→`minimal`. `dayOfWeekFormat` `dddd`→`full`,
   `ddd`→`mid`, `dd`→`minimal`.
2. `migrate__1p1p0__1p2p0`: rename `dayOfWeekFormat`→`headerLabelFormat`, `isDayOfWeekActive`→`isHeaderLabelActive`,
   `dayOfWeekColor`→`headerLabelColor`, `dayOfWeekFontSizeFactor`→`headerLabelFontSizeFactor`,
   `dayOfWeekFont`→`headerLabelFont`. Each rename applies only if the old key is truthy.

After migration, each field is parsed as described in §1 and the store is initialised **before first render**.
Unknown keys are ignored. Invalid enum values are not validated: they pass through, the `switch` falls
through with `format = ''`, and moment formats an empty token as its **default ISO timestamp**
(`2026-12-18T00:00:00+10:30`), which then gets drawn on the icon. [FIX]: validate and fall back to the default.

**Both `/use?…` and `/use/?…` must keep working.** The legacy export used trailing slashes.

New URLs should add `v=2` (ADR-006) so future renderer changes can be versioned. Legacy URLs (no `v`)
are decoded with the exact rules above.

## 9. Persisted preferences (`localStorage`, same origin ⇒ users keep these)

| Key | Format | Read rule | Write rule |
|---|---|---|---|
| `systemFonts` | JSON `string[]` | parse, else `[]` | after first detection |
| `customFonts` | JSON `string[]` | parse, else `[]` | on every add/remove (newest first) |
| `isDarkMode` | `'true'` or absent | `'true'`→dark. absent→`prefers-color-scheme` | dark→`'true'`. light→**remove key** (Q7) |
| `preferredLocale` | moment-style code, e.g. `en_AU`, `fr`, `zh_Hant_TW` | stored value, else `navigator.languages[0]` with the **first** `-` replaced by `_`, else `en` | on locale change |

The new code **must keep these keys and read the legacy formats**, so that users keep their fonts and preferences and a
rollback to the legacy app stays seamless (see 08 §6). Convert locales to BCP-47 (`en_AU`→`en-AU`) **on read**. Keep
writing the legacy format until the legacy app is decommissioned [DECIDE].

## 10. Fonts

- The candidate list is **1,766** font names (borrowed from deviceinfo.me), defined in `utilities/detect-fonts.js`.
- Detection works by putting a `<span>` with `mmmmmmmmmmlli` at 72px on `body` and measuring `offsetWidth/offsetHeight` for
  `monospace`, `sans-serif` and `serif`. A font counts as present if any of `font, base` differs from `base`. That is about 5,300
  synchronous layouts on the main thread.
- Detection runs only when `customFonts + systemFonts` is empty (first visit). It runs inside `setTimeout(…, 1000)`, behind
  a full-screen "Preparing for your first design..." message. Timing is sent to analytics as `detect_fonts_duration`.
- Available fonts = `[...customFonts, ...systemFonts]`. Each font `<select>` lists `sans-serif`, `serif`,
  `monospace`, then a **selectable** `---` separator (bug, [FIX]), then the available fonts.
- Add a custom font: run `detectFont(name)`. If it is missing, show a blocking `alert("Unable to find system font called '<name>'.
  Please check spelling and try again")`. Otherwise prepend it and send analytics `FeatureUsed('Custom Font')`.
- Shared design with missing fonts: after loading, every design font that is neither in available fonts nor
  detectable is replaced by `sans-serif`, with a warning alert `Font "<name>" doesn't exist, using default instead`.

## 11. UI inventory (designer, `/use`)

Layout is a CSS grid with columns `1fr 400px` and rows `70px 1fr 70px 44px`. Areas:

```
'header        sidebar-header'
'canvas        sidebar'
'canvas        sidebar-footer'
'footer        footer'
```

- **header**: h1 "Calendar Icons Generator" plus a button labelled "Switch to Months" / "Switch to Dates".
- **canvas**: today's icon, large. Each repaint pushes the canvas to the **favicon** (`canvasToFavicon`). AdSense
  728×90 below it.
- **sidebar-header**: *Share* button, dark-mode switch (sun ☀ / moon ☾ icons).
- **sidebar**: row of [*Manage Fonts*] [*Change Locale*], then the panels in this order:
  1. **Background** (no toggle): colour, border radius slider (inverted).
  2. **Date** (title "Date" / "Month No."): colour, font size slider, font select, format radio `01 | 1 | 1st`.
  3. **Header** (toggle): colour, height slider.
  4. **Header Label** (toggle): colour, *[dates only]* type radio `Days | Months` (choosing Months while format
     is `minimal` forces `full`), format radio with labels taken from today's date, font size slider, font select.
  5. **Outline** (toggle): colour, thickness slider.
  - A panel with its toggle off hides all of its controls, including the colour.
  - Every colour change sends analytics `FeatureUsed('<Title> Toggled')` (mislabelled, Q9).
  - AdSense 380×120 at the bottom of the sidebar.
- **sidebar-footer**: *Generate* button.
- **footer**: link "Version 1.2.1" (to a Notion changelog), "Suggestions or Issues? Please email me" (mailto
  calendariconsgenerator@gmail.com), "Created by Luke Denton".
- **Alerts**: a stack of toasts (error/warning/success/info). Each disappears after 3s, oldest first.

**Generate dialog** ("Generate Icons"):
- *(dates only)* "Which Year?" with a year stepper: − / text input (`pattern=[0-9]{4}`; empty is allowed and stored as `''`) / +.
- "Preview" box with the preview strip. *(dates only)* "Please note, this isn't a preview of all icons that will be generated,
  just this current month".
- Checkbox "Include empty {days|month} icons?". It says *days* only for dates + labelType days.
- Button "Generate". While working it reads "Generating" and is disabled. Work starts after `setTimeout(50)` so the label can repaint.
  On completion: close, then open the **Success dialog**.

**Success dialog** ("Success!"): "Your icons should now be available in your downloads folder", Reddit logo,
"Why not share your incredible design in our community? Join us at **/r/CalendarIcons**", [Copy URL for
Design], [Join Community ↗] (to reddit.com/r/CalendarIcons, analytics `Visit Community`), and PayPal.me donation link
`https://www.paypal.me/lukedenton20/5` (analytics `paypal_me`).

**Manage Fonts dialog**: "Add Custom Font" input with [Add], then a list "Custom Fonts Added" (each row has a 🗑 button) or
"No custom fonts added", then [Done].

**Change Locale dialog**: `<select>` of 435 moment-style locale codes with English labels, the note "App will refresh
once Set button is clicked. Current customizations will be preserved", and [Set]. Clicking Set writes the share URL, then
`location.reload()` after 1s (Q8).

## 12. Theme

The `data-theme="dark|light"` attribute on the dashboard root switches CSS variables. **Only the designer** is themed. The marketing
site has no dark mode.

| Token | Light | Dark |
|---|---|---|
| background | `#ffffff` | `#222222` |
| panel background | `whitesmoke` | `#333333` |
| design-area background | `#edf4f6` | `#333333` |
| text | `#222222` | `whitesmoke` |
| border | `#e3e4e8` | `#111111` |

Brand colours (legacy `src/styles/global.scss`): `--color-mid` / `--heading-color--accent` `#754dc0`, `--color-light` `#bdaae1`,
`--color-dark` `#6940b6`, gradient `#261743 → #35205b`. The UI font is **Montserrat** 300/400/600 (from Google Fonts in legacy. It will be self-hosted, see 09).

## 13. Integrations

| Integration | Legacy implementation | Notes |
|---|---|---|
| Google Analytics | gtag.js with **`UA-64572841-2`** | **Universal Analytics stopped processing data on 1 July 2023**, so nothing has been collected since then. On `localhost` events go to `console.log` instead |
| AdSense | `react-adsense`, client `ca-pub-8235545116983936`. Slots: landing `8373853191` (728×90), designer canvas `3322927447` (728×90), sidebar `4621576299` (380×120) | `public/ads.txt`: `google.com, pub-8235545116983936, DIRECT, f08c47fec0942fa0`. **Missing from the Astro WIP** |
| Error tracking | Bugsnag, self-hosted as `/error-capture.js` (renamed to get past ad blockers) | |
| Mailchimp | JSONP `<script>` injection to `dev.us4.list-manage.com/subscribe/post-json?u=ae62805c4d35e3d2eeeb135ef&id=7a5555520e&c=document.MC_callback&EMAIL=…`, plus the honeypot field `b_ae62805c4d35e3d2eeeb135ef_7a5555520e` and the hidden group `group[68347][1]=1` | **Appears broken in production**: `emailForm.getAttribute` is called on a ref object, not `.current`. `EMAIL` is not URL-encoded. **Kept and repaired** (ADR-010) |
| Polyfills | `polyfill-fastly.io` ES2015–2019 | Drop it. All target browsers are evergreen |
| Offline | `next-offline` service worker | Deferred. See ADR-011 for removing the old SW |

**Analytics events** (category / action / label). They carry over into the typed event map (ADR-010):

| Trigger | Action | Category | Label |
|---|---|---|---|
| Nav "Use App" | `Use App` | `started_app` | `Landing` |
| Final CTA | `Start Designing` | `started_app` | `Landing` |
| Hero "Get Started" | `Get Started` | `started_app` | `Landing` |
| Signup attempt / success | `Signup Attempted` / `Signup Completed` | `general` | `Landing` |
| Join community | `Visit Community` | `general` | `Landing` |
| Generate | `icons_created` | `generate` | year |
| Generate: per element | colour hex / `'default'` / size / format / font | `customization` | `Background Colour`, `Header Colour`, `Header Size`, `Header Label Colour`, `Header Label Date Format` (actually font size, Q9), `Header Label Format`, `Header Label Font`, `Date Colour`, `Date Format`, `Outline Colour`, `Colour`, `Element Disabled` |
| Timings | `timing_complete` | `Icon Generation` / `Font List Building` | `generation_duration`, `zip_duration`, `download_duration`, `total_duration`, `detect_fonts_duration` |
| Custom font added | `true` | `customization` | `Custom Font` |
| PayPal click | `clicked` | `paypal_me` | — |

## 14. Marketing site

| Route (legacy, trailing slash) | Content |
|---|---|
| `/` | Nav, Hero (+ email signup + "Get Started"), Features (6 cards), Community (Reddit), How (3 steps), AdSense, Preview, Dark-mode promo, Where (Notion / Windows folders / Android-iOS), CTA "Start Designing Now", About + Change Log list (all posts) |
| `/use/` | Designer |
| `/change_log/` | List of posts |
| `/change_log/<slug>/` | Post page: title, HTML body, date. 8 posts, newest is `bug-fixes-release-1-2-1` |

Head: `<title>Calendar Icons Generator</title>`, description "Generate an entire years worth of unique calendar icons,
absolutely free!", favicon set under `/images/favicon/*`, `theme-color #ffffff`, `msapplication-*`. Images use
`<picture>` with a WebP source and a JPG/PNG fallback, explicit `width`/`height`, and `loading="lazy"`. `public/sitemap.xml`
(Screaming Frog, 2020) lists `/`, `/use/`, `/change_log/` and the posts. The Astro WIP renames the change log to `/updates/` (see ADR-009).

## 15. Quirk register

| # | Quirk | Treatment | Rationale |
|---|---|---|---|
| Q1 | Outline **off** still offsets the drawing by `O/2` and keeps the full size `C`. With width 5% at 280px this leaves a 7px transparent strip top/left and crops bottom/right | **[FIX]** use `O = 0` when the outline is off | Visible defect. The width only persists from an earlier setting |
| Q2 | Header-label font size and centre use `C`, while the date uses `s` | **[PRESERVE]** | Defines the look of every existing design. Candidate for renderer v2 |
| Q3 | Date x-centre is `s/2`, offset left by `O/2` | **[PRESERVE]** | Same as Q2 |
| Q4 | `minimal` header label renders a weekday even in months style. Switching style does not normalise it | **[FIX]** normalise to `full` whenever weekday names are not applicable | Produces wrong icons |
| Q5 | Months preview strip compares against the current year, not the display year | **[FIX]** | Bug |
| Q6 | Preview canvas is not DPR-aware (blurry on HiDPI) and is measured once | **[FIX]** preview only. Export stays at 280px CSS = device px | No change to output |
| Q7 | Choosing *light* on a dark-preferring OS is not persisted | **[FIX]** store `'false'` (legacy reads it correctly as light) | Backward compatible |
| Q8 | Locale change reloads the page | **[FIX]** apply live | Not needed once locale is passed explicitly |
| Q9 | Mislabelled analytics (`<Title> Toggled` on colour change, "Date Format" for font size) | **[FIX]** in the new event map | GA is being re-established anyway |
| Q10 | `---` separator is selectable as a font | **[FIX]** | Bug |
| Q11 | URL `0` falls back to the default. `isX=0` means true | **[PRESERVE]** for legacy URLs, **[FIX]** for `v=2` | Compatibility |
| Q12 | Invalid enum values pass through and render moment's ISO timestamp on the icon | **[FIX]** validate and fall back to the default | Bug |
| Q13 | Year input accepts `''` and non-4-digit values, and generation then iterates an invalid date | **[FIX]** integer 1000–9999 | Bug |
| Q14 | Generation blocks the main thread and holds 366 canvases plus base64 strings in memory | **[FIX]** batched `toBlob` with progress | No change to output |
| Q15 | Font detection blocks the main thread behind a 1s splash | **[FIX]** chunked or idle detection, so the UI is usable immediately | No change to output |
| Q16 | Mailchimp signup is broken. The email is not encoded | **[FIX]** kept and repaired, with the same endpoint and audience (ADR-010) | Decision 2026-12-19 |
| Q17 | `borderRadius` is decoded with `parseInt`, so a shared `7.5` arrives as `7` (the slider step is 0.1) | **[FIX]** use `parseFloat` | Reproduces what the sharer actually designed |
