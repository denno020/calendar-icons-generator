# WS5a — Designer Shell and Canvas · Phase 2 · Parallel · Size M

**Goal:** the `/use/` page shell, the bootstrap sequence, the layout, the live design canvas, the preview strip, the favicon and the theme toggle.
This workstream also owns the **composition root**, which is where WS5b's and WS5c's pieces are mounted.

**Owned paths:** `src/features/designer-shell/**`, `src/features/design-canvas/**`, `src/features/theme/**`, `src/hooks/useFormatter.ts`,
`use/index.html`, `src/entries/designer.client.tsx`.
**Consumes:** stores and platform (WS2), `paintIcon`, `toPainterOptions`, `prepareCanvas`, `previewSetFor`, `createFormatter` (WS1),
composites (WS3), and the top-level component folders of `features/customize` (WS5b) and `features/{share,generate,fonts,locale}` (WS5c),
imported via `@/features/…` (there are no feature barrels, ADR-008).
**Soft start:** build against stubs from G0. Deliver `PreviewStrip` **early**, because WS5c's Generate dialog uses it.

## Tasks

| ID | Task | Acceptance |
|---|---|---|
| WS5a-01 | `use/index.html`: title, description, canonical, the pre-paint theme script (reads `isDarkMode`, falls back to `prefers-color-scheme`), a static skeleton of the grid for fast LCP, and `<noscript>` | No theme flash. Lighthouse shows LCP from the skeleton |
| WS5a-02 | `bootstrap.ts` + `designer.client.tsx` per 04 §4.1: synchronous hydration of preferences, design and fonts, the formatter load, render, idle font detection, then the **missing-font fallback with a warning toast** (02 §10) and decode-warnings toast. Wrap it in an error boundary that reports through `ErrorReporter` and shows a friendly fallback | E2E E5, E14, E15 |
| WS5a-03 | `src/hooks/useFormatter.ts` (a **global** hook, named export, imported as `@/hooks/useFormatter` by WS5b and WS5c): returns `createFormatter(locale)` for the current locale. It's synchronous and cached, with no loading state. **Deliver it first**, as WS5b and WS5c need it | Changing the locale re-renders the labels without a reload (Q8) |
| WS5a-04 | `DesignerLayout` (grid areas from 02 §11, sidebar width 400px as in legacy, tuned in visual review. Layout via `DesignerLayout.module.css` grid areas), `AppHeader` (title plus the design-style switch, a Kokonut pick or a `SegmentedControl`), `AppFooter` (version from `config`, links per OQ-10, mailto, credit), `Sidebar` (scroll area; header slot = Share + ThemeToggle; body = `FontsAndLocaleRow` + `CustomizePanels`; footer = `GenerateButton`) | Matches legacy information architecture |
| WS5a-05 | `IconCanvas` (props `spec`, `cssSize`, `onPainted?`). DPR-aware, repaints when the design, formatter or size changes. `DesignCanvas` (today's date, sized with a `ResizeObserver`, favicon update throttled to animation frames). `PreviewStrip` (`previewSetFor`, 90px, virtualised if needed) | Browser test: the canvas repaints on a store change. Preview counts are correct (Q5) |
| WS5a-06 | `ThemeToggle` (sun/moon plus Switch) → `preferences.setTheme`, honouring Q7 | E2E E12 |
| WS5a-07 | Designer `AdSlot`s (canvas 728×90, sidebar 380×120) via `platform/ads`, with space reserved so there's no layout shift | No CLS when the ads load |
| WS5a-08 | *(P2, OQ-9)* Responsive: below ~900px the sidebar becomes a `Sheet` or `Drawer`, and the canvas stays visible | Usable at 360px wide |

## Status & Handoff (owned by WS5a)
- **Inbox:** —
- **State:** not started
- **Done:** —
- **Deviations:** —
- **Requests:** —
- **Follow-ups:** —
