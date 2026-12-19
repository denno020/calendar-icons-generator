# WS5c — Flows and Dialogs (Share, Generate, Success, Fonts, Locale) · Phase 2 · Parallel · Size M

**Goal:** every user flow that leaves the canvas: sharing a design, generating and downloading the pack, the success and
community prompt, managing custom fonts, and switching locale **without a reload**.

**Owned paths:** `src/features/share/**`, `src/features/generate/**`, `src/features/fonts/**`, `src/features/locale/**`.
**Consumes:** WS2 stores, `encodeDesign`, clipboard, analytics, and `supportedLocales` (WS1, `domain/format`). WS1 is reached through `useGenerationStore.start`.
WS3 composites and Kokonut picks. WS5a `PreviewStrip` (`@/features/design-canvas/PreviewStrip`) and `useFormatter` (`@/hooks/useFormatter`).
**Exports:** `ShareButton`, `GenerateButton`, `FontsAndLocaleRow` (mounted by WS5a's Sidebar).

## Tasks

| ID | Task | Acceptance |
|---|---|---|
| WS5c-01 | `useShareDesign()` + `ShareButton` (04 §4.3): `replaceState` to `/use/?<v2 params>`, copy to the clipboard, toast "URL has been copied to clipboard!". Copy failure gives an error toast that shows the URL so it can be copied by hand | E2E E6 |
| WS5c-02 | `GenerateButton` (a Kokonut pick if approved) opens `GenerateDialog`: *(dates only)* "Which Year?" with `YearStepper`, the "Preview" box with `PreviewStrip` and the dates-only note, the checkbox "Include empty {days\|month} icons?" (02 §11 wording rule), the Generate action with **progress** and **Cancel**, and a disabled state while running | E2E E8–E10, E17 |
| WS5c-03 | `SuccessDialog`, opened when `generation.status === 'success'`: copy and links from 02 §11, "Copy URL for Design" (reuses `useShareDesign`), Join Community (`visit_community`), PayPal donation (`paypal_clicked`), `BrandIcon`s | Visual review against legacy |
| WS5c-04 | `ManageFontsButton` + `ManageFontsDialog`: add (inline result for `not-installed`, `duplicate` and `empty`, no `alert()`), list (newest first) with remove, the "No custom fonts added" empty state, Done. Fires `custom_font_added` | E2E E13 |
| WS5c-05 | `LocaleButton` + `LocaleDialog`: searchable list (`supportedLocales()`), each entry showing its **native and English labels**, with search matching either (L3, ADR-005). The current locale is preselected. Set calls `preferences.setLocale`, which **applies live** (Q8). The legacy note "App will refresh…" is removed | E2E E11 |
| WS5c-06 | `FontsAndLocaleRow`: the two triggers side by side (the legacy top row) | ✔ |
| WS5c-07 | Browser tests for each dialog: focus trap, Esc closes, keyboard-only operation | axe clean |
| WS5c-08 | **Lazy-load every dialog** (`React.lazy(() => import('@/features/generate/GenerateDialog'))`; default exports make this direct). Only the trigger buttons are in the initial bundle | The designer initial JS budget is met (07 §10) |

## Status & Handoff (owned by WS5c)
- **Inbox:** —
- **State:** not started
- **Done:** —
- **Deviations:** —
- **Requests:** —
- **Follow-ups:** —
