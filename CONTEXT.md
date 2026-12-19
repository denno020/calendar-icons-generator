# Calendar Icons Generator — Domain Context

## What this app is

A client-side tool that generates a full year's worth of calendar date icons as downloadable PNG files inside a ZIP. Users customise the visual design (colours, fonts, layout, border radius, etc.) and download the result.

---

## Bounded Contexts

### Landing Page
Static marketing content rendered server-side by Astro. Sections: Hero, Features, Community, How, Preview, Where, LatestPosts (change log), Nav, Footer.

### Icon Designer App
A client-side React SPA mounted as an Astro `client:only="react"` island on the `/use` route. No server-side rendering. All state lives in the browser.

### Change Log
Static content pages rendered server-side by Astro using **Content Collections** (`.md` files with frontmatter).

---

## Glossary

**Design Style** — The mode the designer is in. Either `"dates"` (one icon per day of the year) or `"months"` (one icon per month).

**Icon** — A single square PNG image representing one date or month. Rendered onto an HTML Canvas element by `CanvasPainter`.

**CanvasPainter** — The core rendering class. Takes a canvas element, a JS `Date`, and a `CanvasPainterOptions` object. Produces a single icon. Uses `Intl.DateTimeFormat` (not moment.js) for all date/locale formatting.

**Design Canvas** — The live preview area in the app showing the currently designed icon.

**Design Previews** — A scrollable strip showing previews of all icons that will be generated (all days in the year, or all 12 months).

**Customizations** — The collective term for all user-adjustable visual properties: header, header label, date, background, outline, border radius.

**Header** — The coloured band at the top of an icon (can be toggled off).

**Header Label** — Text displayed inside the Header. Can be either the day-of-week name or the month name, in `full`, `mid`, or `minimal` format. (Previously called "Day of Week" in v1.0–v1.1.)

**Date** — The numeric day value displayed in the body of an icon.

**Outline** — An optional border drawn around the edge of an icon.

**Design Style Toggle** — UI control for switching between `dates` and `months` Design Style.

**Include Empty Days** — A flag that, when true, adds blank placeholder icons (no date number) to the generated set.

**Shareable URL** — A URL encoding the full Customizations state as query parameters on the `/use` route, allowing users to share or bookmark designs.

**Store** — The Zustand store (`useAppStore`) that holds all app state. Initialised with `displayDefaults`, then optionally hydrated from a Shareable URL via a single `hydrate()` action.

**LocalStore** — A wrapper around `localStorage`. Persists: dark mode preference, detected system fonts, custom fonts, locale preference.

**System Fonts** — Fonts detected on the user's OS via the `detect-font` utility (canvas text-width comparison). Cached in `LocalStore` after first detection.

**Custom Fonts** — Font names manually entered by the user. Stored in `LocalStore`.

**Available Fonts** — The merged list of System Fonts + Custom Fonts shown in font pickers.

**Font Detection** — A one-time scan run on first app load (deferred 1 second) that measures text widths against baseline fonts to determine which system fonts are installed.

**Locale** — An IETF BCP 47 language tag (e.g. `"en"`, `"fr"`, `"ja"`) controlling how month and day names are formatted on icons. Persisted in `LocalStore`. Passed explicitly to `Intl.DateTimeFormat` — not set globally.

**Migrations** — Pure functions that mutate a raw URL params object to upgrade it from an older Shareable URL format to the current one. Run before hydrating the Store. Currently: `1.0.1 → 1.1.0` and `1.1.0 → 1.2.0`.

**Generate** — The action of rendering all icons for the selected year/design style and packaging them into a ZIP file for download. Triggered via the Generate button → modal flow.

**ZIP** — The downloadable output. Icons are organised into folders by month (for date design style) or flat (for month design style). Created with the `jszip` npm package.

**Dark Mode** — A `data-theme="dark"` attribute on the dashboard root element that switches CSS custom property tokens. Preference persisted in `LocalStore`.

---

## Architectural Decisions

### Framework
- **Astro** with Cloudflare adapter (was: Next.js 9)
- Landing page and Change Log: Astro `.astro` components, server-rendered
- Icon Designer App: React island, `client:only="react"`

### Styling
- Landing page: **Tailwind CSS** (was: Bootstrap 4 / react-bootstrap)
- App dashboard: **CSS Modules** with CSS custom properties for theming (was: SCSS)
- App component-level styles: CSS Modules (was: SCSS per-component)
- Bootstrap: **removed entirely**

### State Management
- **Zustand** (was: React Context + `useStore` talonn pattern)
- URL hydration: single `hydrate(partialState)` action called from a `useEffect` in `App.tsx` on mount, after migrations are applied

### Date / Locale Formatting
- **`Intl.DateTimeFormat`** (was: moment.js)
- Locale passed explicitly per call, not set globally
- Used in: `CanvasPainter`, `create-zip`

### Color Picker
- **`@uiw/react-color`** (was: `@simonwep/pickr`)

### Slider
- Native **`<input type="range">`** (was: `react-slider`)

### ZIP Generation
- **`jszip` npm package** directly (was: locally bundled `jszip.min.js`)

### Error Tracking
- **Sentry** (was: Bugsnag)

### PWA / Offline
- **Deferred** — not part of this migration (was: `next-offline`)

### WebP Detection
- **Dropped** — replaced by Astro's `<Image>` / `<Picture>` components

### Routing
- No client-side router. Shareable URL updates use `window.history.pushState` directly

### Change Log Posts
- **Astro Content Collections** with `.md` files (was: hard-coded JS objects with inline HTML)

### TypeScript
- All files are TypeScript. No `any` types. `CanvasPainterOptions` interface derived from `displayDefaults.ts`.

### Fonts
- UI font: **Montserrat** loaded from Google Fonts in `Layout.astro` (shared by all pages)
- Icon content fonts: user-selected from Available Fonts list
- Polyfills: **removed entirely**
