# WS3 — Design System (shadcn/ui + KokonutUI + shared composites) · Phase 1 · Parallel · Size M

**Goal:** a themed, accessible component layer. It has shadcn/ui primitives restyled to the brand, a vetted shortlist of KokonutUI
components, and the **presentational** composites WS5 builds with (04 §5). None of it knows about stores.

**Owned paths:** `src/components/ui/**`, `src/components/kokonutui/**`, `src/components/shared/**`, `src/lib/**`,
`src/styles/theme.css`, `dev/playground.html`, `src/entries/playground.client.tsx`.
**Consumes:** the composite Props contracts (WS0 stubs). **Consumed by:** WS4 and WS5.
**Styling rule (ADR-014):** vendored `ui/` and `kokonutui/` keep their Tailwind classes. **Our composites in `shared/` use only their own
`X.module.css`**, read the tokens from `theme.css`, and never add Tailwind utility strings.

## Tasks

| ID | Task | Acceptance |
|---|---|---|
| WS3-01 | `theme.css`: map the brand (`#754dc0` accent, `#bdaae1` light, `#6940b6` dark, gradient `#261743 → #35205b`) and the legacy dashboard palette (02 §12) onto shadcn CSS variables for `:root` and `.dark`. Montserrat as `--font-sans`. Radius scale | Light and dark playground screenshots are attached to the PR |
| WS3-02 | Restyle the installed shadcn components **through `theme.css` tokens only**: no forks of component logic and no edits to their class strings beyond what `shadcn add` produces | `shadcn diff` shows only token or class changes |
| WS3-03 | Implement the composites, replacing the WS0 stubs **without changing Props**. Each lives in its own folder with a default export, `index.ts` and `X.module.css`. Customise wrapped shadcn parts by passing `className={classes.x}` (unlayered module CSS wins over layered utilities): `SettingsSection`, `ColorField` (react-colorful in a Popover; `onPreview` while dragging, `onCommit` on close, revert on Esc/cancel), `ValueSlider` (shadcn Slider; `inverted`; rAF-throttled `onChange`; icon or label; value tooltip), `SegmentedControl<T>` (ToggleGroup, single, required), `FontCombobox` (Command; search; the generic families pinned in a group, a **real** separator (Q10), each option rendered in its own font; virtualised if needed), `YearStepper` (−/+, numeric input, 1000–9999), `ClientOnly`, `BrandIcon` (`reddit`, `paypal` SVGs), `AdSlot` (fixed-size reserved box, `onMount(el)` callback) | Component tests (07 §7). axe is clean in the playground |
| WS3-04 | **KokonutUI vetting.** Browse kokonutui.com and shortlist candidates for: landing hero background, hero text effect, CTA button, feature cards, the designer's **Generate** button, the design-style switch, the year picker, and a success-dialog flourish. Score each on SSR safety (no `window` at import or render), keyboard and screen-reader access, `prefers-reduced-motion`, and gzip size | A shortlist table in Handoff, with a recommended pick per slot. The integrator or you sign it off |
| WS3-05 | Install the approved Kokonut components (`shadcn add @kokonutui/<name>`). Wrap any that aren't SSR-safe in `ClientOnly`, with a static fallback of the same size (no CLS) | They build and prerender without warnings |
| WS3-06 | Dev playground (`dev/playground.html`, served by `vp dev` only and excluded from the production input), showing every composite and the Kokonut picks in both themes | Reviewers use it |

## Notes and pitfalls
- Composites are **presentational**: props in, callbacks out. Don't import from `store`, `features` or `render` (the architecture check enforces this).
- Keep vendored file names (`dialog.tsx`, …) and their **named** exports, so `shadcn add` and `shadcn diff` keep working. Vendored files are
  exempt from the folder, default-export and CSS-module rules (ADR-008/014), but **not** from type checking.
- `FontCombobox` may hold up to ~1,800 fonts, each previewed in its own face. Measure `cmdk` filtering and render cost. If it's sluggish,
  render previews only for visible rows, or replace the list part with a virtualised listbox (no new dependency without a request).
- Kokonut components pull in `motion`. Picks used in the designer must be lazy-loadable, so `motion` stays out of the designer's initial bundle (07 §10).
- Kokonut files may contain `"use client"`. That's harmless in Vite. Leave it in so updates stay clean.
- Precision controls (sliders, selects, switches) stay on shadcn primitives. Kokonut is for delight (ADR-003).

## Status & Handoff (owned by WS3)
- **Inbox:** (Integrator, WS0-13) The nine composites exist in `src/components/shared/` as native-element stubs with frozen Props (04 §5 table, plus the JSDoc on each prop). Replace the insides; Props changes go through 06 §5. `ClientOnly` already works and has no CSS module. `tests/contracts/composites.test.tsx` (Integrator) renders each one through its folder and must keep passing.
- **State:** not started
- **Done:** —
- **Kokonut shortlist:** *(table goes here)*
- **Deviations:** —
- **Requests:** —
- **Follow-ups:** —
