# WS5b — Customisation Panels · Phase 2 · Parallel · Size M

**Goal:** the five settings sections plus the connected font picker, so that every legacy control (02 §11) exists, is wired to
`useDesignStore`, and behaves the way legacy did.

**Owned paths:** `src/features/customize/**`.
**Consumes:** `useDesignStore` and `useFontsStore` (+ `selectAvailableFonts`) from WS2, composites from WS3, `useFormatter` from WS5a (`@/hooks/useFormatter`),
and `platform/analytics`.
**Exports:** `CustomizePanels` (mounted by WS5a's Sidebar).

## Tasks

| ID | Task | Acceptance |
|---|---|---|
| WS5b-01 | `ConnectedFontPicker`: `FontCombobox` fed by `selectAvailableFonts`, with `sans-serif`/`serif`/`monospace` pinned | No `---` value is possible (Q10) |
| WS5b-02 | `BackgroundSection` (no toggle): `ColorField` → `background.color`. `ValueSlider` **inverted**, 3.6–20, step 0.1 → `background.radiusDivisor` | Controls checklist ✔ |
| WS5b-03 | `DateSection`: title "Date" or "Month No." by style. Colour. Size slider 0–100 → `date.sizePercent`. Font picker. `SegmentedControl` `01 / 1 / 1st` → `date.format` | ✔ |
| WS5b-04 | `HeaderSection` (toggle): colour. Height slider 0–100 → `header.heightPercent` | ✔ |
| WS5b-05 | `HeaderLabelSection` (toggle): colour. *(dates only)* type `Days / Months`. Format options labelled with **today's date via `useFormatter`** (`full`, `mid`, and `minimal` only for dates+days). Size slider 1–100. Font picker. `normalizeDesign` handles the minimal→full rule, so don't duplicate it here | ✔. Labels change with the locale |
| WS5b-06 | `OutlineSection` (toggle): colour. Thickness 0.5–5, step 0.1 → `outline.widthPercent` | ✔ |
| WS5b-07 | `CustomizePanels`: order Background → Date → Header → Header Label → Outline. A toggled-off section hides **all** its controls, colour included (02 §11) | ✔ |
| WS5b-08 | Analytics on commit (not on every drag): `colour_changed { element }` (Q9 fixed labels). `track` is throttled | Unit test with the test adapter |
| WS5b-09 | Tests: one browser test per section asserting that control → store field, plus the toggle-hides-controls behaviour | Green |

### Controls checklist (02 §11), tick each one off in the PR
- [ ] Background colour · [ ] Border radius (inverted)
- [ ] Date colour · [ ] Date size · [ ] Date font · [ ] Date format 01/1/1st · [ ] "Month No." title in months style
- [ ] Header toggle · [ ] Header colour · [ ] Header height
- [ ] Label toggle · [ ] Label colour · [ ] Label type (dates only) · [ ] Label format with live labels · [ ] Label size · [ ] Label font
- [ ] Outline toggle · [ ] Outline colour · [ ] Outline thickness

## Status & Handoff (owned by WS5b)
- **Inbox:** —
- **State:** not started
- **Done:** —
- **Deviations:** —
- **Requests:** —
- **Follow-ups:** —
