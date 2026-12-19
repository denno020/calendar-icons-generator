# 04 — Target Architecture

This is the end state of ADR-001…016. The type sketches in §3 are the **Phase-0 contracts**. WS0 commits them as real
`.ts` files with stub implementations, so the parallel workstreams can build against them from the start.

---

## 1. Repository layout (fresh repo; nothing carried over from the Astro WIP)

```
calendar-icons-generator/
├── index.html                    # landing template:  <!--app-head-->  <div id="root"><!--app-html--></div>
├── use/index.html                # designer shell (meta, pre-paint theme script, static skeleton)
├── updates/index.html            # change-log template: CSS only, no <script>
├── content/updates/*.md          # 8 posts (ported from legacy src/posts), flat frontmatter
├── public/
│   ├── images/ …                 # copied from the legacy repo's public/images
│   ├── fonts/montserrat-*.woff2  # self-hosted, subsetted variable font
│   ├── ads.txt  robots.txt  _redirects  _headers
│   └── service-worker.js         # kill switch for the legacy next-offline SW (ADR-011)
├── build/static-pages-plugin.ts  # ADR-002 (only if the spike rejects vite-prerender-plugin)
├── scripts/check-architecture.ts # conventions + boundaries + banned imports (ADR-008/013/014)
├── src/
│   ├── entries/                  # landing.client.tsx · designer.client.tsx · static.server.tsx
│   ├── config/                   # app-config.ts (version, env-driven IDs), env.d.ts
│   ├── hooks/                    # GLOBAL hooks, one file each, named exports, no barrel: useFormatter.ts, …
│   ├── utils/                    # GLOBAL utils, one small file each, named exports, no barrel: yield-to-main.ts, …
│   ├── domain/                   # PURE TypeScript: no React, no DOM, no dependencies
│   │   ├── calendar/             # calendar-date.ts, icon-sets.ts
│   │   ├── design/               # types, defaults, field-decoders, migrations, codec, constraints
│   │   └── format/               # formatter.ts (Intl), locale-rules.ts (types, default dd strategy, registry of curated locales),
│   │                             # locales/<lang>.ts (one file per curated locale, so parallel work never conflicts), locale.ts
│   ├── render/                   # Canvas + export: DOM-aware, React-free
│   │   ├── painter/              # paint-icon.ts, round-rect.ts, painter-options.ts, canvas-setup.ts
│   │   ├── generate-pack.ts      # orchestration (async iterable → client-zip), progress, abort
│   │   ├── zip-names.ts          # naming rules (02 §7)
│   │   └── download.ts
│   ├── store/                    # design/ · preferences/ · fonts/ · generation/
│   │                             #   each: use<Name>Store.ts, selectors.ts, types.ts (no index.ts)
│   ├── platform/                 # storage/ clipboard/ analytics/ ads/ errors/ font-detection/ favicon/ theme/ mailchimp/ (no index.ts)
│   ├── features/                 # designer UI, one folder per feature, one folder per component (no feature barrel)
│   │   ├── designer-shell/       # DesignerLayout/, AppHeader/, AppFooter/, Sidebar/, bootstrap.ts
│   │   ├── design-canvas/        # IconCanvas/, DesignCanvas/, PreviewStrip/
│   │   ├── customize/            # CustomizePanels/, BackgroundSection/, DateSection/, HeaderSection/,
│   │   │                         # HeaderLabelSection/, OutlineSection/, ConnectedFontPicker/
│   │   ├── fonts/                # ManageFontsButton/, ManageFontsDialog/
│   │   ├── locale/               # LocaleButton/, LocaleDialog/
│   │   ├── share/                # ShareButton/, useShareDesign.ts
│   │   ├── generate/             # GenerateButton/, GenerateDialog/, SuccessDialog/
│   │   └── theme/                # ThemeToggle/
│   ├── marketing/
│   │   ├── routes.ts             # typed route manifest
│   │   ├── content/              # posts loader (build-time), frontmatter parser
│   │   ├── pages/                # LandingPage/, UpdatesIndexPage/, UpdatePage/, NotFoundPage/
│   │   └── sections/             # Nav/, Hero/, SignUp/, Features/, Community/, HowItWorks/, Preview/,
│   │                             # DarkModePromo/, WhereToUse/, FinalCta/, AboutAndUpdates/, SiteFooter/
│   ├── components/
│   │   ├── ui/                   # shadcn/ui (vendored, Tailwind, CLI-managed)
│   │   ├── kokonutui/            # KokonutUI (vendored, Tailwind, CLI-managed)
│   │   └── shared/               # OUR composites (CSS Modules), §5
│   ├── lib/utils.ts              # cn() only: the path shadcn's CLI and vendored code expect. Our utils go in utils/
│   └── styles/
│       ├── globals.css           # @import "tailwindcss"; @import "./theme.css"; font-face; minimal resets
│       └── theme.css             # design tokens (shadcn variable names), :root + .dark
├── tests/  e2e/ · fixtures/ (incl. legacy-zips/) · legacy-oracle/ (verbatim legacy CanvasPainter.js + legacy-options.js, moment devDep)
│         resemblance/ (legacy/ captures + inventories, recipes/{legacy,new}/<S>.ts, accepted/<S>.json, report/; new/ is gitignored; 11)
├── vite.config.ts · cloudflare.config.ts · tsconfig.json · tsconfig.node.json · components.json
├── playwright.config.ts · .node-version
└── docs/migration/
```

Example component folder (ADR-008 / ADR-014):

```
src/features/customize/DateSection/
├── DateSection.tsx
├── DateSection.module.css
├── DateSection.module.css.d.ts   # generated typed class names, committed (ADR-014: `pnpm css-types`)
├── DateSection.test.tsx
├── FormatPicker/                 # private sub-component → its own folder
│   ├── FormatPicker.tsx
│   ├── FormatPicker.module.css
│   └── index.ts
└── index.ts                      # component-folder barrels are the ONLY index.ts files in src/
```

## 2. Module boundaries

`scripts/check-architecture.ts` enforces these rules, plus `import/no-cycle`.

```mermaid
graph LR
  entries --> features & marketing & store & platform
  features --> hooks & store & render & platform & domain & components
  hooks --> store & domain & platform
  marketing --> components & platform_analytics[platform/analytics + mailchimp + ads] & config
  store --> domain & platform
  render --> domain
  platform --> domain
  components_shared[components/shared] --> components_ui[components/ui] & components_k[components/kokonutui] & lib
```

| Layer | May import | Must not import |
|---|---|---|
| `domain/*` | nothing (not even npm packages) | React, DOM, anything else in `src` |
| `utils/*` | nothing in `src` (generic helpers only) | React, `store`, anything app-specific (that belongs in `domain`) |
| `render/*` | `domain`, `client-zip` (dynamic import) | React, `store`, `features` |
| `platform/*` | `domain` (types) | React components, `store` |
| `store/*` | `domain`, `platform`, `zustand` | `features`, `render`, components |
| `hooks/*` | `domain`, `store`, `platform`, `utils`, React | `features`, `marketing`, components |
| `components/shared` | `components/ui`, `components/kokonutui`, `lib`, `react-colorful`, `lucide-react` | `store`, `features`, `render` (**presentational only**) |
| `features/*` | everything above | another component's private sub-folders. Import another feature's **top-level** component folders and modules only (`@/features/customize/DateSection`, not its private `@/features/customize/DateSection/FormatPicker`) |
| `marketing/*` | `components`, `platform/{analytics,mailchimp,ads}`, `config` | `store`, `render`, `features` |
| anywhere in `src/` | — | the 09 §5 list (`moment`, `zod`, `jszip`, …) |

`render/*` and `platform/*` may also import `utils`.

`store/*` may also `import type` from `render/types.ts`, because `GenerationState` exposes `GenerateProgress`. It never imports render
code: the generation store gets `generatePack` and `downloadBlob` through `provideGenerationRuntime` (§3.4), which the designer bootstrap
calls before the first render, and its tests pass fakes. That keeps the stores runnable in Node.

### 2.1 Imports and exports (ADR-008)

| Rule | Example | Enforced by |
|---|---|---|
| Anything outside the current folder is imported via **`@/`** (→ `src`), from anywhere: `src/`, `tests/`, `scripts/` | `import { useFormatter } from '@/hooks/useFormatter';` | check-architecture (no `../`); lint `no-restricted-imports` pattern `../*` if Oxlint supports patterns (WS0 verifies) |
| `./` only reaches the current folder or its own sub-folders | `import classes from './DateSection.module.css';` · `import FormatPicker from './FormatPicker';` | check-architecture |
| **No barrels** except component folders. Hooks, utils, stores, domain, render, platform and features are imported **by file** | `import { decodeDesign } from '@/domain/design/codec';` | check-architecture (an `index.ts` is allowed only in a folder `X/` that contains `X.tsx`) |
| Components: **default export**, imported through the folder | `import ColorField from '@/components/shared/ColorField';` | check-architecture |
| Everything else: **named exports** only, no `export default` | `export const useFormatter = () => …;` | check-architecture (default export outside a component `.tsx` fails) |
| Type-only imports use `import type` | `import type { Design } from '@/domain/design/types';` | lint `consistent-type-imports` + `verbatimModuleSyntax` |

## 3. Contracts (Phase-0 type sketches)

### 3.1 Domain: design

```ts
// src/domain/design/types.ts
export type DesignStyle = 'dates' | 'months';
export type HeaderLabelType = 'days' | 'months';
export type HeaderLabelFormat = 'full' | 'mid' | 'minimal';
export type DateFormat = 'full' | 'minimal' | 'ordinal';
export type HexColor = `#${string}`;             // validated by field decoders at the boundary

export type Design = {
  readonly style: DesignStyle;
  readonly background: { readonly color: HexColor; readonly radiusDivisor: number };   // 3.6–20, 20 ⇒ square
  readonly header: { readonly enabled: boolean; readonly color: HexColor; readonly heightPercent: number };
  readonly headerLabel: {
    readonly enabled: boolean; readonly color: HexColor; readonly type: HeaderLabelType;
    readonly format: HeaderLabelFormat; readonly font: string; readonly sizePercent: number;
  };
  readonly date: { readonly color: HexColor; readonly format: DateFormat; readonly font: string; readonly sizePercent: number };
  readonly outline: { readonly enabled: boolean; readonly color: HexColor; readonly widthPercent: number };
};
export type DesignPart = Exclude<keyof Design, 'style'>;

// defaults.ts     → export const DEFAULT_DESIGN: Design            (values: 02 §1)
// constraints.ts  → export const normalizeDesign: (d: Design) => Design   (Q4)
// codec.ts
export type DecodeResult = { readonly design: Design; readonly warnings: readonly string[]; readonly schemaVersion: 1 | 2 };
export declare const decodeDesign: (params: URLSearchParams) => DecodeResult;
export declare const encodeDesign: (design: Design) => URLSearchParams;   // v=2 + all legacy keys (ADR-006)
```

### 3.2 Domain: calendar and format

```ts
// src/domain/calendar/calendar-date.ts   (API mirrors Temporal.PlainDate for a future swap)
export type CalendarDate = { readonly year: number; readonly month: number /* 1–12 */; readonly day: number };
export declare const addDays: (d: CalendarDate, n: number) => CalendarDate;
export declare const addMonths: (d: CalendarDate, n: number) => CalendarDate;
export declare const dayOfWeek: (d: CalendarDate) => 0 | 1 | 2 | 3 | 4 | 5 | 6;   // 0 = Sunday
export declare const toUtcInstant: (d: CalendarDate) => Date;                       // Date.UTC(y, m-1, d)
export declare const toIsoDate: (d: CalendarDate) => `${number}-${string}-${string}`;

// src/domain/calendar/icon-sets.ts
export type IconKind = 'date' | 'month' | 'blank-weekday' | 'blank-month';
export type IconSpec = { readonly kind: IconKind; readonly date: CalendarDate };
export declare const iconSetFor: (o: { style: DesignStyle; labelType: HeaderLabelType; year: number; includeBlanks: boolean }) => readonly IconSpec[];
export declare const previewSetFor: (o: { style: DesignStyle; year: number; today: CalendarDate }) => readonly IconSpec[];

// src/domain/format/types.ts
export type Locale = string & { readonly __brand: 'BCP47' };
export type DateTextFormatter = {
  readonly locale: Locale;
  headerLabel(date: CalendarDate, design: Pick<Design, 'style' | 'headerLabel'>): string;  // 02 §5
  dateText(date: CalendarDate, style: DesignStyle, format: DateFormat): string;
  monthFolder(date: CalendarDate): string;     // "01 January"
  weekdayName(date: CalendarDate): string;     // "Sunday"
};
export declare const createFormatter: (locale: Locale) => DateTextFormatter;   // sync, cached per locale
export declare const normalizeLocale: (raw: string) => Locale;                  // "en_AU" → "en-AU"
export type LocaleOption = { readonly code: Locale; readonly nativeLabel: string; readonly englishLabel: string };   // L3
export declare const supportedLocales: () => readonly LocaleOption[];
```

### 3.3 Render

```ts
// src/render/painter/types.ts
export type Canvas2DLike = Pick<CanvasRenderingContext2D,
  'clearRect' | 'beginPath' | 'moveTo' | 'lineTo' | 'quadraticCurveTo' | 'closePath' | 'fill' | 'stroke' |
  'fillText' | 'fillStyle' | 'strokeStyle' | 'lineWidth' | 'font' | 'textAlign' | 'textBaseline'> &
  { readonly canvas: { readonly width: number; readonly height: number } };

export type PainterOptions = {            // legacy option names (02 §3), already derived
  size: number; designStyle: DesignStyle; headerLabelType: HeaderLabelType;
  backgroundColor: HexColor; borderRadius: number;
  isHeaderActive: boolean; headerColor: HexColor; headerHeight: number;
  isHeaderLabelActive: boolean; headerLabelColor: HexColor; headerLabelFormat: HeaderLabelFormat;
  headerLabelFontSize: number; headerLabelFont: string;
  dateColor: HexColor; dateFormat: DateFormat; dateFontSize: number; dateFont: string;
  isOutlineActive: boolean; outlineColor: HexColor; outlineWidth: number;
};
export declare const toPainterOptions: (design: Design, size: number) => PainterOptions;
export declare const paintIcon: (ctx: Canvas2DLike, spec: IconSpec, opts: PainterOptions, fmt: DateTextFormatter) => void;

// src/render/generate-pack.ts
export type GenerateRequest = { design: Design; year: number; includeBlanks: boolean; locale: Locale };
export type GenerateProgress = { phase: 'painting' | 'zipping'; done: number; total: number };
export type GenerateResult = { blob: Blob; fileName: string; timings: Record<'paint' | 'zip' | 'total', number> };
export declare const generatePack: (req: GenerateRequest, onProgress: (p: GenerateProgress) => void, signal?: AbortSignal) => Promise<GenerateResult>;
```

### 3.4 Stores

```ts
export type DesignState = {
  design: Design;
  setPart: <K extends DesignPart>(part: K, patch: Partial<Design[K]>) => void;   // applies normalizeDesign
  setStyle: (style: DesignStyle) => void; toggleStyle: () => void;
  hydrate: (design: Design) => void; reset: () => void;
};
export type ThemePreference = 'light' | 'dark' | 'system';
export type PreferencesState = { theme: ThemePreference; locale: Locale; setTheme: (t: ThemePreference) => void; setLocale: (l: Locale) => void };
export type AddFontResult = { ok: true } | { ok: false; reason: 'not-installed' | 'duplicate' | 'empty' };
export type FontsState = {
  systemFonts: readonly string[]; customFonts: readonly string[]; detection: 'idle' | 'running' | 'done';
  addCustomFont: (name: string) => AddFontResult; removeCustomFont: (name: string) => void; detectSystemFonts: () => Promise<void>;
};
export type GenerationState = {
  year: number; includeBlanks: boolean;
  status: 'idle' | 'generating' | 'success' | 'error'; progress: GenerateProgress | null; error: string | null;
  setYear: (y: number) => void; setIncludeBlanks: (v: boolean) => void;
  start: () => Promise<void>; cancel: () => void; acknowledge: () => void;
};
// selectors.ts e.g. export const selectAvailableFonts = (s: FontsState) => …   (memoised)
```

### 3.5 Platform ports

```ts
export type KeyValueStorage = { get(key: string): string | null; set(key: string, v: string): void; remove(key: string): void };
export type ClipboardPort = { writeText(text: string): Promise<void> };
export type FontDetector = { isInstalled(font: string): boolean; detectAll(candidates: readonly string[], o?: { signal?: AbortSignal; chunkSize?: number }): Promise<string[]> };
export type AnalyticsPort = { track<E extends EventName>(name: E, params: EventParams[E]): void; timing(name: TimingName, ms: number): void };
export type ErrorReporter = { capture(error: unknown, context?: Record<string, unknown>): void };
export type MailchimpSubscribe = (email: string, signal?: AbortSignal) => Promise<{ ok: true } | { ok: false; message: string }>;
```

### 3.6 Marketing route manifest

```ts
export type StaticRoute = {
  readonly path: '/' | `/${string}/`;
  readonly outFile?: string;                  // e.g. '404.html' for the not-found page
  readonly template: 'index.html' | 'updates/index.html';
  readonly hydrate: boolean;
  readonly head: { title: string; description: string; canonical: string; ogImage?: string; jsonLd?: object };
  readonly sitemap: { priority: number; changefreq: 'weekly' | 'monthly' | 'yearly' } | null;
  readonly render: () => React.ReactNode;
};
```

### 3.7 Where the contracts and stubs live (WS0-12)

The sketches above are committed as `types.ts` files, which the Integrator owns (06 §3). Each one also declares the **signature type** of
every contract function (`DecodeDesign`, `PaintIcon`, `GeneratePack`, …), and the implementing module annotates its export with it
(`export const decodeDesign: DecodeDesign = …`). A stream therefore can't change a signature without touching the frozen `types.ts`.
Stubs carry a `// STUB(WSx)` marker naming the stream that replaces them (`rg -n 'STUB\(WS' src`).

| Contract (`types.ts`) | Implementation (named export) | Phase-0 state | Replaced by |
|---|---|---|---|
| `domain/design/types.ts` | `defaults.ts` `DEFAULT_DESIGN` | **real** (02 §1) | — |
| | `constraints.ts` `normalizeDesign` · `codec.ts` `decodeDesign`, `encodeDesign` | stub: identity · defaults · `v=2` only | WS2 |
| `domain/calendar/types.ts` (`CalendarDate`, `Weekday`, `IsoDate`, `IconSpec`, …) | `calendar-date.ts` `addDays`, `addMonths`, `dayOfWeek`, `toUtcInstant`, `toIsoDate` · `icon-sets.ts` `iconSetFor`, `previewSetFor` | stub (works, no blanks) | WS1 |
| `domain/format/types.ts` | `formatter.ts` `createFormatter` · `locale.ts` `normalizeLocale`, `supportedLocales` | stub: English only | WS1 |
| `render/painter/types.ts` | `painter-options.ts` `toPainterOptions` · `paint-icon.ts` `paintIcon` | stub: grey square + date | WS1 |
| `render/types.ts` (`GenerateRequest`, `GenerateProgress`, `GenerateResult`) | `generate-pack.ts` `generatePack` · `download.ts` `downloadBlob` | stub: empty zip · no-op | WS1 |
| `store/design/types.ts` | `store/design/useDesignStore.ts` `useDesignStore` | stub (working actions) | WS2 |
| `store/preferences/types.ts` | `store/preferences/usePreferencesStore.ts` `usePreferencesStore` | stub (not persisted) | WS2 |
| `store/fonts/types.ts` | `store/fonts/useFontsStore.ts` `useFontsStore` · `store/fonts/selectors.ts` `selectAvailableFonts` | stub (no detection) | WS2 |
| `store/generation/types.ts` (+ `GenerationRuntime`) | `store/generation/useGenerationStore.ts` `useGenerationStore`, `provideGenerationRuntime` | stub | WS2 |
| `platform/storage/types.ts` | `storage.ts` `storage` (stub: memory) · `memory-storage.ts` `createMemoryStorage` (real) | | WS2 |
| `platform/clipboard/types.ts` | `clipboard.ts` `clipboard` (stub: memory) · `memory-clipboard.ts` `createMemoryClipboard` (real) | | WS2 |
| `platform/font-detection/types.ts` | `font-detection.ts` `fontDetector` (stub: generic families) · `memory-font-detector.ts` (real) | | WS2 |
| `platform/analytics/types.ts` (`EventName`, `EventParams`, `TimingName`) | `analytics.ts` `analytics` (stub: drops events) · `memory-analytics.ts` (real) | | WS2 |
| `platform/errors/types.ts` | `errors.ts` `errorReporter` (stub: console) · `memory-error-reporter.ts` (real) | | WS2 |
| `platform/mailchimp/types.ts` | `mailchimp.ts` `subscribe` | stub: always ok | WS2 |
| `platform/theme/types.ts` (`ThemePreference`, `ApplyTheme`) | `theme.ts` `applyTheme` | stub: no OS listener | WS2 |
| `platform/favicon/types.ts` | `favicon.ts` `canvasToFavicon` | stub: no-op | WS2 |
| `platform/ads/types.ts` | `ads.ts` `loadAdSense`, `pushSlot` | stub: no-op | WS2 |
| `marketing/types.ts` (`StaticRoute`) | `marketing/routes.ts` `routes` | stub: `/` and `/updates/` | WS4 |
| — | `utils/yield-to-main.ts` `yieldToMain` · `config/app-config.ts` (version, origin, env IDs, AdSense IDs) | **real** | — |

`ThemePreference` lives in `platform/theme/types.ts`, not with the stores, because `applyTheme` needs it and `platform/` must not import
`store/`. `tests/contracts/stubs.browser.test.ts` runs the seams together; it stays green as the streams replace the stubs.

## 4. Runtime flows

### 4.1 Designer bootstrap (`designer.client.tsx` → `features/designer-shell/bootstrap.ts`)

1. An inline pre-paint script in `use/index.html` reads `isDarkMode` and sets `<html class="dark">` (no flash).
2. Synchronously: `preferences ← storage` (normalise the locale). `design ← decodeDesign(location.search)`. `fonts ← storage`.
3. `createRoot(#root).render(<DesignerApp />)`. The formatter is created synchronously from the locale, and the UI is **usable immediately**.
4. If `systemFonts` is empty: `requestIdleCallback` → `fonts.detectSystemFonts()` (chunked canvas `measureText`), then `timing('detect_fonts_duration')`.
5. After detection: any design font that's unavailable becomes `sans-serif`, with a warning toast (02 §10). Decode warnings get one info toast.

### 4.2 Generate

`GenerateButton` → `GenerateDialog` → `generation.start()` → `generatePack()`:

```ts
const { downloadZip } = await import('client-zip');          // lazy, ~2.6 KB gz
async function* files() {
  for (const spec of iconSetFor(...)) {
    paintIcon(ctx, spec, opts, fmt);
    yield { name: zipPath(spec, fmt, design), input: await toBlob(canvas), lastModified: now };
    onProgress(...); if (++i % 16 === 0) await yieldToMain();
  }
}
const blob = await downloadZip(files()).blob();
```

Then: `download(blob, '<year>.zip')` → `track('icons_generated', …)` + timings → status `success` → `SuccessDialog`.

### 4.3 Share

`useShareDesign()` → `encodeDesign(design)` → `history.replaceState(null, '', '/use/?' + params)` → `navigator.clipboard.writeText(href)`
→ `toast.success('URL has been copied to clipboard!')`. If the copy fails: `toast.error` with the URL shown, so it can be copied by hand.

## 5. Shared composites (owned by WS3, consumed by WS4/WS5)

All are presentational (props in, callbacks out), styled with their own CSS module, and wrap shadcn primitives where useful:
`SettingsSection`, `ColorField`, `ValueSlider`, `SegmentedControl` (generic over a string union), `FontCombobox`, `YearStepper`,
`ClientOnly`, `BrandIcon`, `AdSlot`.

**Frozen Props (WS0-13).** Each lives in `src/components/shared/<Name>/` with its exported `<Name>Props` type; the JSDoc on each prop is
part of the contract. Phase 0 ships native-element stubs (`// STUB(WS3)`); WS3 replaces the insides without changing the Props.

| Composite | Props (all `readonly`; `?` = optional) |
|---|---|
| `SettingsSection` | `title`, `toggle?: { checked, onCheckedChange }`, `children` (not rendered while the toggle is off) |
| `ColorField` | `id`, `label`, `value: HexColor`, `onPreview(color)` (while dragging; once more with the opening colour on cancel), `onCommit(color)` |
| `ValueSlider` | `id`, `label`, `value`, `min`, `max`, `step?`, `inverted?`, `icon?`, `formatValue?`, `onChange(value)` (≤ once per frame), `onCommit?(value)` |
| `SegmentedControl<T>` | `label`, `value: T`, `options: { value: T, label, disabled? }[]`, `onChange(value: T)` |
| `FontCombobox` | `id`, `label`, `value`, `pinnedFonts`, `fonts`, `onChange(font)` |
| `YearStepper` | `id`, `label`, `value`, `min?` (1000), `max?` (9999), `onChange(year)` (valid years only) |
| `ClientOnly` | `children`, `fallback?` (same size, prerendered) |
| `BrandIcon` | `name: 'reddit' \| 'paypal'`, `title?` (none = decorative), `size?` (24) |
| `AdSlot` | `client`, `slot`, `width`, `height`, `onMount(el)` (pass `pushSlot`) |

```tsx
// src/components/shared/ColorField/ColorField.tsx
import { HexColorInput, HexColorPicker } from 'react-colorful';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { HexColor } from '@/domain/design/types';
import classes from './ColorField.module.css';

export type ColorFieldProps = {
  readonly id: string;
  readonly label: string;
  readonly value: HexColor;
  /** Fires continuously while dragging (live preview). */
  readonly onPreview: (color: HexColor) => void;
  /** Fires once when the popover closes with a committed colour. */
  readonly onCommit: (color: HexColor) => void;
};

const ColorField = ({ id, label, value, onPreview, onCommit }: ColorFieldProps) => {
  // … preview / commit / revert-on-cancel (02 §11)
  return (
    <Popover>
      <PopoverTrigger className={classes.swatch} style={{ '--swatch': value } as React.CSSProperties} aria-label={label} id={id} />
      <PopoverContent className={classes.panel}>{/* HexColorPicker + HexColorInput */}</PopoverContent>
    </Popover>
  );
};

export default ColorField;
```

```css
/* ColorField.module.css: unlayered, so it wins over vendored Tailwind utilities */
.swatch {
  inline-size: 2rem;
  block-size: 2rem;
  border-radius: var(--radius-sm);
  background: var(--swatch);
  border: 1px solid var(--border);

  &:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
}
.panel { padding: 0.75rem; display: grid; gap: 0.5rem; }
```

## 6. Tooling configuration (illustrative; WS0 confirms the exact keys against the Vite+, Vite 8 and `cf` docs)

```ts
// vite.config.ts
import { defineConfig } from 'vite-plus';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { cloudflare } from '@cloudflare/vite-plugin';      // per the cf spike
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare(), /* static pages (ADR-002) */ /* CSS-module typing (ADR-014) */],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },   // must match tsconfig "paths" (WS0-04)
  css: {
    transformer: 'lightningcss',
    lightningcss: { cssModules: { pattern: '[name]_[local]_[hash]' } }   // deterministic across SSR + client
  },
  build: {
    cssMinify: 'lightningcss',
    rolldownOptions: { input: { landing: 'index.html', designer: 'use/index.html', updates: 'updates/index.html' } }
  },
  test: {
    projects: [
      { test: { name: 'unit', environment: 'node', include: ['src/domain/**/*.test.ts', 'src/store/**/*.test.ts', 'src/render/**/*.node.test.ts', 'scripts/**/*.test.ts'],
                exclude: ['**/*.browser.test.ts'] } },   // e.g. format.parity.browser.test.ts must run in Chromium (07 §4)
      { test: { name: 'browser', include: ['src/**/*.test.tsx', 'src/**/*.browser.test.ts', 'tests/legacy-oracle/**/*.test.ts'],
                browser: { enabled: true, /* Playwright provider per Vite+ docs */ instances: [{ browser: 'chromium' }] } } }
    ]
  },
  lint: { options: { typeAware: true, typeCheck: true } /* + ADR-013 rules, no-restricted-imports from 09 §5 */ },
  fmt: { singleQuote: true, tabWidth: 2, trailingComma: 'none', ignorePatterns: ['dist/**', 'src/components/ui/**', 'src/components/kokonutui/**'] },
  staged: { '*': 'vp check --fix' }
});
```

```ts
// cloudflare.config.ts (keys confirmed by the WS0-09 spike, ADR-011)
import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'calendar-icons-generator',
    compatibilityDate: '2026-12-16',
    // No directory key: the Vite plugin writes the assets to .cloudflare/output/v1/workers/default/assets/ (scripts/build-output.ts)
    assets: { htmlHandling: 'auto-trailing-slash', notFoundHandling: '404-page' }
  }
});
```

```jsonc
// tsconfig.json (compilerOptions, key parts)
{
  "target": "ES2023", "lib": ["ES2023", "DOM", "DOM.Iterable"], "module": "ESNext", "moduleResolution": "bundler",
  "jsx": "react-jsx", "strict": true, "noUncheckedIndexedAccess": true, "exactOptionalPropertyTypes": true,
  "noImplicitOverride": true, "noUnusedLocals": true, "noUnusedParameters": true, "noFallthroughCasesInSwitch": true,
  "verbatimModuleSyntax": true, "isolatedModules": true, "resolveJsonModule": true, "skipLibCheck": true,
  "types": ["vite/client"], "paths": { "@/*": ["./src/*"] }
}
```

```jsonc
// package.json scripts
{ "dev": "vp dev", "build": "vp build", "preview": "vp preview", "check": "vp check", "test": "vp test",
  "e2e": "playwright test", "check:arch": "node scripts/check-architecture.ts",
  "capture:legacy": "playwright test --project=capture-legacy", "shots": "playwright test --project=shots",
  "resemblance": "playwright test --project=resemblance", "resemblance:report": "node tests/resemblance/report.ts",
  "deploy": "cf deploy", "prepare": "vp config" }
```

`components.json`: shadcn with `tsx: true`, `tailwind.css: src/styles/globals.css`, aliases `@/components/ui` and `@/lib/utils`, and
`registries: { "@kokonutui": "https://kokonutui.com/r/{name}.json" }`.

## 7. Dependencies

The complete list with rationale is in **09 §3 (runtime)** and **09 §6 (dev)**. Anything not listed there needs an integrator-approved request (06 §6).
