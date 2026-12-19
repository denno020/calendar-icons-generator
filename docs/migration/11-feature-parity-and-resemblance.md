# 11 — Feature Parity and Visual Resemblance (browser verification)

**Goal:** prove in a real browser that **every legacy feature exists** in the new app, and that the new UI **resembles** the legacy one.
The UI library is different, so the styling will differ. Layout, order, labels, copy, controls and flows should not, except for the listed
deviations.

The rendered icons are a separate, stricter check: 0-pixel diff against the legacy oracle (07 §3). This doc covers everything around the
icons.

---

## 1. What already existed, and the gaps this doc closes

Already planned:
- canvas and format parity in Chromium (07 §3–§4);
- 17 E2E flows (07 §8);
- the controls checklist (WS5b);
- manual QA in three browsers (08 §4).

Gaps:
1. **No single list of features**, so nothing showed that *everything* was covered. → §2, the feature matrix.
2. **No legacy reference** for the UI. "Visual review against legacy prod" depended on someone opening both sites by hand, and legacy
   prod disappears at cutover. → §3, reference captures taken now.
3. **No automated check that labels, copy, controls and layout survived the port.** → §4.
4. **No defined loop for an agent to compare its UI against legacy while building.** → §6.

## 2. Feature matrix

Every user-facing legacy feature, with how it's verified. Before **G2**, every row is green: either its automated checks pass, or it
has a ticked manual check in 08 §4.

- If someone finds a legacy behaviour that isn't listed, they add a row through the integrator.
- *Target* says "same" unless the spec allows a change (02 [FIX], ADR-005 L1–L5, or an ADR).
- E# = E2E flow (07 §8). S# = reference state (§3).

**Marketing site**

| ID | Legacy feature | 02 | Target | Verified by |
|---|---|---|---|---|
| FT-01 | Landing sections in this order: Nav, Hero, Features (6 cards), Community, How (3 steps), AdSense, Preview, dark-mode promo, Where, CTA, About + change-log list | §14 | Same. The About copy drops "built using NextJS" | E1, 07 §9, E22, S01 |
| FT-02 | "Use App", "Get Started" and "Start Designing Now" open `/use/` in a new tab, each sending its analytics event | §13–14 | Same, as typed GA4 events | E2 |
| FT-03 | Email signup in the hero | §13 | Same UI. The Mailchimp call is fixed (ADR-010) | E20, S04 |
| FT-04 | The change-log list on the landing page links to every post | §14 | Same, linking to `/updates/…` | E1, E3 |
| FT-05 | Change-log index and 8 post pages (title, body, date) | §14 | Moved to `/updates/` with 301s (ADR-009). Ships 0 JS | E3, E4, S02, S03 |
| FT-06 | Head: title, description, favicons, theme colour. `sitemap.xml`, `robots.txt`, `ads.txt` | §13–14 | Same, plus canonical and OG tags | 07 §9 |
| FT-07 | AdSense: landing 728×90, canvas 728×90, sidebar 380×120 | §13 | Same slots, with space reserved so there's no layout shift | E21 |

**Designer: layout, header, footer**

| ID | Legacy feature | 02 | Target | Verified by |
|---|---|---|---|---|
| FT-10 | Grid: header, canvas, a 400px sidebar with its own header and footer, and the page footer | §11 | Same regions in the same places | E22 (layout), S10 |
| FT-11 | Title plus "Switch to Months" / "Switch to Dates" | §11 | Same. The control may become a segmented switch | E18, S10, S11 |
| FT-12 | Large canvas showing today's icon. Every repaint updates the favicon | §6, §11 | Same | E5, E18 |
| FT-13 | Share: URL copied, toast "URL has been copied to clipboard!" | §8 | Same, plus `v=2`. If copying fails, the toast shows the URL | E6, S24 |
| FT-14 | Dark-mode switch (sun/moon), designer only, persisted | §9, §12 | Same (Q7 fixed) | E12, S10 dark |
| FT-15 | Footer: version link, "Suggestions or Issues? Please email me" (mailto), "Created by Luke Denton" | §11 | Same, with the version number updated | E22 (inventory) |
| FT-16 | Toast stack (error, warning, success, info). Each disappears after 3 s, oldest first | §11 | Same | WS5a component test, S24 |

**Designer: customisation**

| ID | Legacy feature | 02 | Target | Verified by |
|---|---|---|---|---|
| FT-20 | [Manage Fonts] [Change Locale] above the panels | §11 | Same | S10 |
| FT-21 | Panels in order: Background → Date → Header → Header Label → Outline | §11 | Same | WS5b-07, E22 (order) |
| FT-22 | All 19 controls in the WS5b checklist, with legacy ranges and steps; the border radius slider is inverted | §11 | Same | WS5b-09, E18 |
| FT-23 | A toggled-off panel hides all its controls, including the colour | §11 | Same | WS5b-09, S12 |
| FT-24 | The "Date" panel is titled "Month No." in months style | §11 | Same | WS5b-03, S11 |
| FT-25 | Header Label: a Days/Months type (dates only). Picking Months while the format is `minimal` forces `full`. Format labels show today's date in the current locale | §11 | Same | WS5b-05, E11, S13 |
| FT-26 | Font select: generic fonts, a separator, then the available fonts | §10 | The separator can no longer be selected [FIX]. May become a searchable combobox | WS3 `FontCombobox` test, S14 |
| FT-27 | Analytics on colour changes | §11, §13 | Labels fixed (Q9) | WS5b-08 |

**Generate**

| ID | Legacy feature | 02 | Target | Verified by |
|---|---|---|---|---|
| FT-30 | Generate dialog has three parts: | §11 | Same. The preview count is fixed (Q5) | E8–E10, S15, S16 |
| | • a year stepper (dates only; 4 digits, empty allowed) | | | |
| | • a preview strip with the dates-only note | | | |
| | • "Include empty days/month icons?" | | | |
| FT-31 | While working, the button reads "Generating" and is disabled. Then the dialog closes and Success opens | §11 | Same, plus progress and Cancel | E17, S17 |
| FT-32 | Zip: its name, folders and file names (localised), STORE entries | §7 | Same | E8–E11, E23 |
| FT-33 | Success dialog: copy, Reddit logo, Copy URL for Design, Join Community, PayPal | §11 | Same | E19, S18 |
| FT-34 | Generation analytics and timings | §13 | Typed GA4 events | WS2/WS5c unit tests |

**Fonts, locale, persistence**

| ID | Legacy feature | 02 | Target | Verified by |
|---|---|---|---|---|
| FT-40 | First-visit font detection | §10 | Runs in the background in chunks, with no full-screen message | E5, S26 (record only) |
| FT-41 | Manage Fonts: add (checks the font is installed), list newest first, remove, Done; saved across visits | §10–11 | An inline error replaces `alert()` | E13, S19–S21 |
| FT-42 | A shared design with a missing font falls back to `sans-serif`, with a warning toast | §10 | Same | E14, S25 |
| FT-43 | Change Locale: labels and zip names follow the chosen locale | §11 | A searchable list with native and English labels (L3). Applies live, with no reload (L5) | E11, WS5c-05, S22, S23 |
| FT-50 | Legacy share links (every migration), on both `/use` and `/use/` | §8 | Same. Invalid values fall back to defaults [FIX] | E7, F1–F13 |
| FT-51 | Fonts, theme and locale saved in legacy localStorage | §9 | Same keys. The legacy format is still written | E15 |

## 3. Legacy reference captures (`tests/resemblance/`)

Captured **once, early in Phase 1**, from legacy production (`https://calendariconsgenerator.app`; confirmed: it's what users see), before WS4 starts porting. Recaptured
only if legacy changes. They stay in the repo after cutover, as the record of what "resembles legacy" means.

### 3.1 How they're taken

The capture script is `pnpm capture:legacy`, using Playwright with one **legacy recipe** per state (a function that drives legacy into
that state).

- **Block** `pagead2.googlesyndication.com`, `googletagmanager.com`, `google-analytics.com` and `/error-capture.js` with `page.route`.
  - Automated visits must not register AdSense impressions: invalid traffic can get the AdSense account flagged.
  - Blocked ad slots keep their reserved space, so the layout is still correct.
- **Make it deterministic:** the same fixed clock, timezone, locale and generic fonts as the E2E suites (WS6b).
  - Seed `systemFonts` in localStorage, so legacy skips its blocking font detection (except in S26).
  - Load designs through share URLs, so both apps start from the same state.
- **Run it in the CI Playwright image** via a manually triggered job, so rasterisation and fonts match the machine that runs the
  comparisons. WS6 commits the job's artifact.
- **Viewports:** desktop is 1440×900 for every state. Mobile (390×844) is captured for S01–S03 and S10 only.
- **Themes:** designer states are captured in light and dark. The marketing site is light only.

### 3.2 What's captured per state

- `legacy/<S>.<viewport>.<theme>.png`: a full-page screenshot, or the dialog, for dialog states.
- `legacy/<S>.inventory.json`: the state's **inventory**:
  - every visible text string, normalised;
  - every control, as `{ kind, label }`, where `kind` is one of `button`, `link`, `checkbox`, `switch`, `radio`, `slider`, `select` or
    `text`;
  - every link's `href`.
  - For designer states, it also records the **region boxes** (§4.2) and the **panel order**; for the landing page, the **section
    heading order**.

### 3.3 Legacy zips

The same run generates three zips **on legacy**:
1. the default design, dates, 2026;
2. months style with blanks;
3. dates for 2028 with blank days, in `fr`.

Each is saved as `tests/fixtures/legacy-zips/<name>.json`, holding the zip name and, for each entry, its path and a SHA-256 of its
decoded RGBA pixels. E8–E11 compare names against these files instead of hand-written manifests. E23 also compares the pixels.

### 3.4 States

| S | State | How to get there | Owner (new recipe) |
|---|---|---|---|
| S01 | Landing, full page | `/` | WS4 |
| S02 | Updates index | legacy `/change_log/`, new `/updates/` | WS4 |
| S03 | Newest post | `…/bug-fixes-release-1-2-1/` | WS4 |
| S04 | Signup: success, and error | Mailchimp response stubbed | WS4 |
| S10 | Designer, default design, dates | `/use/` | WS5a |
| S11 | Months style | S10 → "Switch to Months" | WS5a |
| S12 | Header, Header Label and Outline toggled off | share URL | WS5b |
| S13 | Header Label type "Months" | share URL | WS5b |
| S14 | Date font select open | S10 → open the select | WS5b |
| S15 | Generate dialog, dates | S10 → Generate | WS5c |
| S16 | Generate dialog, months, "include empty" ticked | S11 → Generate → tick | WS5c |
| S17 | Generating in progress | S15 → Generate (captured mid-run) | WS5c |
| S18 | Success dialog | after S17 | WS5c |
| S19 | Manage Fonts, empty | S10 → Manage Fonts | WS5c |
| S20 | Manage Fonts, two fonts added | seeded `customFonts` | WS5c |
| S21 | Add a missing font: legacy shows an `alert()` (text captured), new shows an inline error | S19 → add `NotAFont` | WS5c |
| S22 | Change Locale dialog | S10 → Change Locale | WS5c |
| S23 | Designer in `fr` | seeded `preferredLocale` | WS5c |
| S24 | Share toast | S10 → Share | WS5c |
| S25 | Shared link with a missing font: warning toast | share URL with `dateFont=NotAFont` | WS5a |
| S26 | First visit (font detection) | empty localStorage. *Record only*: deliberately different | WS5a |

## 4. Automated checks (E22, Playwright project `resemblance`)

The same states are driven in the new app by **new recipes**:
- one file per state, `tests/resemblance/recipes/new/<S>.ts`, written by the owning stream;
- using role and label selectors, which doubles as an accessibility check;
- a typed list of states makes a missing recipe a failing test once G2 is near. Until then, it's reported as pending.

### 4.1 Inventory check (functionality and copy)

**Every legacy text, control and link in a state's inventory must exist in the new state**, with:
- the same text or label;
- a compatible kind: `select` can become a combobox, `radio` a segmented or toggle group, `checkbox` a switch;
- the same `href`.

Exceptions:
- Extra items in the new app are reported, but don't fail.
- An intended difference goes in `tests/resemblance/accepted/<S>.json` as `{ item, change, to?, reason, ref }`, where `ref` is a
  [FIX], L1–L5 or an ADR. The integrator reviews each one. Expected entries include:
  - the locale dialog's "App will refresh…" note removed (L5), and its `<select>` replaced by a searchable list (L3);
  - `alert()` replaced by an inline error (S21);
  - the footer version number;
  - the About copy;
  - the selectable separator ([FIX]).

### 4.2 Layout check (resemblance)

- **Designer states:** each region's box (header, canvas, sidebar header, sidebar, sidebar footer, footer) is within **±16 px** of
  legacy's at 1440×900. The new layout marks its regions with `data-region`. The panel title order matches legacy.
  - A deliberate layout change (for example, tuning the sidebar width) is an accepted diff with a reason.
- **Landing:** the order of section headings matches legacy exactly.
- **No pixel diffing of the UI.** It would fail by design, because the component library is different. How the UI looks is reviewed by
  people (§5).

### 4.3 When it runs

- On PRs, for the states the PR touches.
- Nightly, for all states.
- At G2, against `vp preview`, and at G3, against staging.

## 5. Side-by-side review

`pnpm resemblance:report` builds `tests/resemblance/report/index.html`. For each state, viewport and theme, it shows legacy | new
side by side, with the missing or extra inventory items and the layout differences. CI uploads it as an artifact.

**"Resembles legacy" means:**
- **Must match:**
  - the same regions in the same places;
  - the same order of sections, panels and controls;
  - the same labels, copy and links;
  - the same type of control where it matters (a slider stays a slider, a choice stays a visible set of options);
  - the same things shown or hidden in each state;
  - the same dialogs, with the same content in the same order;
  - the brand palette and theme tokens (02 §12);
  - Montserrat as the UI font.
- **May differ:**
  - component styling from shadcn/KokonutUI (radii, shadows, focus rings, hover and animation);
  - spacing within reason;
  - icon glyphs;
  - everything listed in §2's *Target* column.

## 6. The agent loop for UI work (WS3, WS4, WS5a–c)

1. **Before building**, the lead views the legacy captures for its states (PNG files open directly in Claude Code) and reads the legacy
   component source.
2. **While building**, the lead runs `pnpm shots S10 S12` (the new app via `vp preview`, written to the gitignored
   `tests/resemblance/new/`) and views the results next to the legacy captures. It iterates until the §5 rubric is met.
3. **Before the PR**, the lead runs `pnpm resemblance -- S10 S12`, which checks the inventory and layout for those states. Any new
   accepted diff needs a reason. The PR lists the states it touched.
4. **The integrator** views the side-by-side report for every UI PR.
5. **You** review the full report and sign it off at **G2**, then look at it again on staging at **G3**, alongside the manual QA in 08 §4.
