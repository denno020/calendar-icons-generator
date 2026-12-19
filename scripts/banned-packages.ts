// Packages that must never be imported from src/ (09 §5, plus the legacy packages 09 §2 removes).
// Shared by the lint config (no-restricted-imports) and scripts/check-architecture.ts.
// Plain data with no imports, so bare `node` and the Vite config loader can both read it.

export type BannedPackage = { readonly name: string; readonly reason: string };

export const BANNED_PACKAGES: readonly BannedPackage[] = [
  {
    name: 'moment',
    reason: 'use Intl + src/domain/format (ADR-005). moment is test-only, in tests/legacy-oracle/'
  },
  { name: 'date-fns', reason: 'use Intl and CalendarDate (ADR-005)' },
  { name: 'dayjs', reason: 'use Intl and CalendarDate (ADR-005)' },
  { name: 'luxon', reason: 'use Intl and CalendarDate (ADR-005)' },
  { name: '@js-temporal/polyfill', reason: 'CalendarDate until Safari ships Temporal (09 §4)' },
  { name: 'zod', reason: 'the codec uses hand-written field decoders (ADR-006)' },
  { name: 'valibot', reason: 'the codec uses hand-written field decoders (ADR-006)' },
  { name: 'yup', reason: 'the codec uses hand-written field decoders (ADR-006)' },
  { name: 'jszip', reason: 'use client-zip (ADR-007)' },
  { name: 'file-saver', reason: 'use URL.createObjectURL + <a download> (09 §2)' },
  { name: 'lodash', reason: 'use the platform (09 §1)' },
  { name: 'lodash-es', reason: 'use the platform (09 §1)' },
  { name: 'classnames', reason: 'use clsx (09 §2)' },
  { name: 'prop-types', reason: 'use TypeScript (09 §2)' },
  { name: 'react-router', reason: 'one route per document, no router (ADR-001)' },
  { name: 'react-router-dom', reason: 'one route per document, no router (ADR-001)' },
  { name: 'wouter', reason: 'one route per document, no router (ADR-001)' },
  { name: 'sass', reason: 'plain CSS Modules (ADR-014)' },
  { name: 'postcss', reason: 'no PostCSS config or plugins (ADR-014)' },
  { name: 'styled-components', reason: 'CSS Modules only, no CSS-in-JS (ADR-014)' },
  { name: '@emotion/react', reason: 'CSS Modules only, no CSS-in-JS (ADR-014)' },
  { name: '@emotion/styled', reason: 'CSS Modules only, no CSS-in-JS (ADR-014)' },
  { name: 'react-icons', reason: 'use lucide-react or a local SVG component (09 §2)' },
  { name: 'react-adsense', reason: 'use the AdSlot component (09 §2)' },
  { name: '@fontsource', reason: 'Montserrat is self-hosted in public/fonts (09 §2)' },
  { name: 'yaml', reason: 'frontmatter is flat key: value, parsed in-repo (09 §6)' },
  { name: 'gray-matter', reason: 'frontmatter is flat key: value, parsed in-repo (09 §6)' },
  { name: 'fast-check', reason: 'hand-rolled generators (07 §5)' },
  { name: 'react-bootstrap', reason: 'use shadcn/ui + CSS Modules (09 §2)' },
  { name: 'bootstrap', reason: 'use shadcn/ui + CSS Modules (09 §2)' },
  { name: '@simonwep/pickr', reason: 'use react-colorful (09 §2)' },
  { name: 'react-slider', reason: 'use the shadcn Slider (09 §2)' },
  { name: 'isomorphic-unfetch', reason: 'use fetch (09 §2)' }
];

/** True when `specifier` is the banned package itself or one of its subpaths (e.g. `moment/min/…`, `@fontsource/montserrat`). */
export const bannedPackageFor = (specifier: string): BannedPackage | undefined =>
  BANNED_PACKAGES.find(({ name }) => specifier === name || specifier.startsWith(`${name}/`));
