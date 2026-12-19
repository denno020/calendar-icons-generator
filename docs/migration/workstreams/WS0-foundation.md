# WS0 — Foundation (Integrator) · Phase 0 · Sequential · Size L

**Goal:** start from an empty tree and build a working Vite+ multi-page skeleton on Cloudflare (`cf`), with every contract frozen, so four agents
can work in parallel without colliding. Nothing here implements real behaviour. This workstream builds the **rails** and runs the three spikes
(prerender, `cf`, CSS Modules) that the rest of the plan depends on.

**Owner:** the Integrator (it owns shared files for the whole migration, see 06 §3).
**Depends on:** nothing. OQ-1, OQ-2, OQ-4, OQ-6, OQ-11 and OQ-12 are answered.

## Tasks

| ID | Task | Acceptance |
|---|---|---|
| WS0-01 | **Clean slate.** The orchestrator's bootstrap has already archived the uncommitted Astro WIP on `archive/astro-wip`, with your confirmation, and cut `migration/main` (10 §7). Without the orchestrator: after confirming with you, delete the uncommitted Astro WIP. Either way, remove the committed Astro starter (`astro.config.mjs`, `src/`, `public/`, `dist/`, `.astro/`, `.vscode/` Astro bits, the Astro README). Keep `CONTEXT.md` and `docs/`. Create `migration/main` | `rg -i astro` only matches docs |
| WS0-02 | **Copy content assets from legacy:** `public/images/**` (including the favicon set and `site.webmanifest`) and `public/ads.txt`. **Self-host Montserrat:** a variable `woff2`, subsetted to latin + latin-ext (OFL licence noted in `public/fonts/LICENSE`) | The files exist. No Google Fonts reference anywhere |
| WS0-03 | Scaffold Vite+ (`vp create`, React + TS) and pin the exact `vite-plus` version. Add `.node-version` (24.11+ or 26.x) and `packageManager` (pnpm) | `vp dev` and `vp build` work |
| WS0-04 | `tsconfig.json` / `tsconfig.node.json` per 04 §6, including the **`@` → `src` alias** in tsconfig `paths` and Vite `resolve.alias`. Prove that `vp dev`, `vp build`, the SSR/prerender build, `vp test` (both projects), `tests/`, `scripts/` and Oxlint's import resolver (`import/no-cycle` must follow `@/` paths) all resolve it | A deliberate type error fails `vp check` (**verify that `vp check` really type-checks. If it doesn't, add a `tsc -b` task**). An `@/` import works in every context listed. A cycle through `@/` paths fails lint |
| WS0-05 | Lint and format per ADR-013, including `no-restricted-imports` for 09 §5 and, if Oxlint supports patterns, for `../*` (otherwise the architecture check alone covers it). Git hooks via `vp config` plus a `staged` block | A pre-commit on a badly formatted file auto-fixes it. Importing `moment` from `src/` fails lint |
| WS0-06 | Tailwind v4 (**for vendored shadcn and Kokonut only**). `globals.css` (Tailwind import, `theme.css` import, `@font-face`). Seed `theme.css` with the 02 §12 tokens under shadcn variable names. `shadcn init`. `components.json` with the `@kokonutui` registry. Install the base shadcn components from 06 §6 | Vendored components compile and render |
| WS0-07 | Install every dependency in 09 §3 and §6. Nothing else | The lockfile contains no package from 09 §5 except test-only `moment` |
| WS0-08 | **Prerender spike (≤ 1 session):** `vite-prerender-plugin` on Vite 8 / Vite+ **with the Cloudflare Vite plugin present**. Check head tags, `/updates/<slug>/` discovery, dev parity, and identical CSS-module class names between the server and client builds. Otherwise use the in-repo plugin (ADR-002) | ADR-002 updated |
| WS0-09 | **`cf` spike (≤ 1 session):** install the pinned `cf`. Run `cf init`/`cf migrate` on the skeleton. Confirm and record in ADR-011: (a) Vite+ and the Cloudflare Vite plugin coexist (`vp dev` runs the Workers runtime); (b) static-asset config keys for directory, trailing slashes, 404 page and `run_worker_first`; (c) `_redirects` and `_headers` honoured; (d) per-branch or preview deploys; (e) custom-domain command; (f) CI token variable and non-interactive use; (g) **telemetry opt-out**. Deploy the placeholder to `*.workers.dev` | ADR-011 updated with confirmed commands and keys. Any Wrangler fallback is listed explicitly |
| WS0-10 | **CSS Modules spike (≤ 1 session):** `css.transformer: 'lightningcss'` with a deterministic `cssModules.pattern`. Typed class names via (A) `vite-css-modules` `generateSourceTypes` or (B) an in-repo `lightningcss`-based `.d.ts` generator (a dev plugin plus a `vp check` pre-step). Prove: `classes.missing` is a type error; SSR and client names match; a module class passed to a shadcn `Button` overrides its Tailwind utility (unlayered beats layered); dark-mode tokens work in both | ADR-014 updated with the chosen option. Decide whether generated `.d.ts` files are committed or git-ignored |
| WS0-11 | MPA skeleton: `index.html`, `use/index.html` (with the pre-paint theme script), `updates/index.html` (no script). Placeholder entries. `build.rolldownOptions.input` | `dist/` has all three pages and they deploy via `cf` |
| WS0-12 | **Contracts:** every type in 04 §3, plus the real `DEFAULT_DESIGN` (02 §1), plus **stub implementations**, plus `src/utils/yield-to-main.ts` (real, as WS1 and WS2 both need it). The stub painter fills a grey square and draws the date. The stub codec returns defaults. Stub stores work with defaults. The stub formatter is English-only. In-memory platform adapters. The route manifest has `/` and `/updates/` | `vp check` green. Each stub has a `// STUB(WSx)` marker |
| WS0-13 | **Shared composite stubs** (04 §5) with **final Props**. Each is in its own folder with a default export, `index.ts` and an empty `X.module.css`, and uses native elements inside | WS4 and WS5 can build against them |
| WS0-14 | **Legacy oracle bootstrap:** copy legacy `CanvasPainter.js` verbatim into `tests/legacy-oracle/`, add `moment` as a **devDependency (test-only)**, configure the Vitest `browser` project, and add one test that renders the default design through the oracle (OQ-11: moment stays test-only) | Passes in CI Chromium |
| WS0-15 | `scripts/check-architecture.ts` enforces: (1) an `index.ts` exists only in a component folder `X/` containing `X.tsx`, and only re-exports; (2) a component `.tsx` default-exports one component named like its file and folder; (3) no default export in any non-component module (hooks, utils, stores, domain, render, platform, config); (4) `X.module.css` is imported only by `X.tsx`; (5) no string-literal `className` outside `src/components/{ui,kokonutui}`; (6) no `../` imports, so anything outside the current folder goes through `@/`; (7) no deep imports into another component's private sub-folders; (8) the import boundaries from 04 §2; (9) no 09 §5 package in `src/`. Vendored `src/components/{ui,kokonutui}` are exempt from (1)–(3) | Each rule has a failing fixture test |
| WS0-16 | CI: install → `vp check` → `vp test` (with Playwright browsers) → `check-architecture` → `vp build`. Deploy jobs come later (WS6d) | Green on `migration/main` |
| WS0-17 | Seed `tests/fixtures/designs.ts` (names) and `tests/fixtures/legacy-urls.ts` (F1–F12 hrefs, expectations left to WS2) | The files exist |
| WS0-18 | Create a `ws/*` branch per workstream from `migration/main`. Fill in the status board (06 §8) | The board is current |
| WS0-19 | Rewrite the `CONTEXT.md` "Architectural Decisions" section to match 03, keeping the glossary. Write the project README (commands, conventions, links to these docs) | No contradictions |

| WS0-20 | **Agent guidance (10 §4, §6):** `CLAUDE.md` at the repo root with the conventions, the known traps, the gate commands and links to these docs. Confirm how effort is set per session and per subagent, and that a subagent can run in an isolated worktree | A fresh session given only `CLAUDE.md` and a brief follows the conventions: its first diff passes `check-architecture` with no fixes |

**Gate G0** is in 05 §3. You approve it before Phase 1 starts.

## Out of scope
Real rendering, codec, store logic, UI design or marketing content.

## Status & Handoff (owned by the Integrator)
- **Inbox:** —
- **State:** in progress (Integrator session on `migration/main`)
- **Spike outcomes:** prerender: — · cf: — · CSS Modules: —
- **Done:** WS0-01, WS0-02, WS0-03, WS0-04
- **Deviations:**
  - WS0-01: `rg -i astro` also matches comments in `scripts/orchestrator/` (human-owned, not edited) and the `CONTEXT.md` glossary, which WS0-19 rewrites.
  - WS0-02: Montserrat ships as **two** variable WOFF2 files (`montserrat-latin-wght.woff2` 30 KB, `montserrat-latin-ext-wght.woff2` 60 KB) selected by `unicode-range`, rather than one combined 78 KB file, so English pages load only the latin file. The weight axis is limited to 300–600 (legacy loaded 300/400/600; a 700 request resolves to 600, as it did with Google Fonts).
  - WS0-03: toolchain pinned at `vite-plus` **1.11.1** (Vite 8.4.4 via `@voidzero-dev/vite-plus-core@8.4.4001`, Vitest 5.1.2, Oxlint 1.98.0, Oxfmt 0.83.0, tsrs 7.1.0-rc.5), Node **26.15.1** (`.node-version`), pnpm **12.30.1** (`packageManager`), TypeScript **7.1** (native). `vite` is overridden to the Vite+ core through the pnpm catalog, as `vp create` sets it up, so third-party Vite plugins resolve the same Vite.
  - WS0-04: three tsconfig files instead of 04 §6's two. `tsconfig.json` is a solution file (`files: []`, references, plus a copy of `paths` for tools that only read the root, such as the shadcn CLI); `tsconfig.app.json` holds the strict options for `src/` and `tests/` (minus `tests/e2e`, `tests/resemblance`); `tsconfig.node.json` extends it with Node types for `*.config.ts`, `scripts/`, `build/`, `tests/e2e`, `tests/resemblance`. A root config that both includes files and references another project requires `composite` (which forbids `noEmit`), so the solution layout `vp create` generates is the one that works. Node globals don't leak into `src/` (a `process` probe in `src/` fails `vp check`).
  - WS0-04: `vp check` **does** type-check (tsrs, through `lint.options.typeAware` + `typeCheck`): deliberate errors in `src/`, `tests/`, `tests/e2e/` and `scripts/` each failed it, so no `tsc -b` task is needed. Verified `@/` in `vp dev` (transform + `ssrLoadModule`), `vp build` (client and `--ssr`), both Vitest projects (`extends: true` inherits the alias), `vpx` and Oxlint `import/no-cycle` (a two-file `@/` cycle errors).
  - WS0-04: plain `node scripts/x.ts` (Node type stripping) can't resolve `@/`. Scripts the orchestrator runs with bare `node` (`check-architecture.ts`) import only Node built-ins and `./` siblings; a script that needs `src/` runs with `vpx`.
- **Requests:** —
- **Follow-ups:** —
