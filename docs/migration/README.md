# Calendar Icons Generator: Migration Plan (Next.js → React on Vite+ and Cloudflare)

**Status:** decisions recorded 2026-12-19 (see 03, decision log) · **Scope:** move the production app (`calendar-icons-generator-nextjs`,
Next 9 / React 16, v1.2.1) onto a fresh, fully typed React 19 codebase. The constraint: **without breaking existing shared design links, users'
saved fonts and preferences, or SEO**.

---

## 1. TL;DR

1. **Fresh start on Vite+ (`vp`).** It's one React 19 + TypeScript codebase. The marketing pages are **prerendered to static HTML** at build time
   and `/use/` is a client-only SPA. **The Astro WIP is discarded.** Content (copy, posts, images) comes straight from the legacy repo.
2. **Cloudflare Workers static assets, managed with the new `cf` CLI** (`cloudflare.config.ts` + the Cloudflare Vite plugin). `cf` is in
   **open beta**, so a WS0 spike confirms static-asset options, `_redirects`/`_headers`, previews and CI before anything depends on them.
3. **Conventions you set:**
   - React components are `const X = () => {}` + `export default X`, one per folder, with an `index.ts` barrel that only re-exports.
   - **Everything else** (hooks, utils, stores, domain) uses **named exports** and has **no barrel**: import the file itself.
   - **`@` → `src`**: anything outside the current folder is imported as `@/…` (`@/hooks/useFormatter`). No `../`.
   - **CSS Modules are paired 1:1** with their component, written in plain modern CSS (nesting, custom properties). No Sass, no PostCSS config. Lightning CSS handles CSS Modules.
   - **Tailwind exists only because shadcn and Kokonut need it**, and it's used only inside their vendored files.
4. **moment.js is gone.** No date library at all: `Intl` covers names and digits. A small curated `locale-rules.ts` covers the two things
   Intl can't do (two-letter weekdays and ordinals). A 40-line `CalendarDate` handles date maths, ready to swap for `Temporal` once Safari ships it.
   Where the browser's locale data differs from moment, **the browser wins** (you welcomed localisation improvements; ADR-005 lists L1–L5).
   moment survives only as a test-only dependency of the legacy oracle, deleted at G4.
5. **Library review (09):**
   - **Every legacy runtime dependency except React is removed or replaced**, including moment, JSZip, file-saver, react-bootstrap,
     react-icons, react-adsense, pickr, prop-types, and the unused isomorphic-unfetch.
   - Swapped in: **client-zip** (~2.6 KB, STORE-only like legacy) instead of JSZip, and a self-hosted Montserrat instead of Google Fonts.
   - No schema library, no date library, no router.
   - The new runtime list is short: React, Zustand, the shadcn/Kokonut set, `react-colorful`, `client-zip` (lazy), and optionally Sentry (lazy).
6. **Kept:** GA4 (existing property), Mailchimp signup (repaired: it's broken in legacy), AdSense (with Google's built-in consent messaging).
7. **Parallelism:** a sequential foundation phase (1 agent) freezes contracts and stubs. Then **4 agents in parallel**, then **3 in parallel**, then
   sequential integration and a human-gated cutover. Coordination relies on contracts-first stubs, a folder-ownership map, one worktree per agent and an integrator who merges (06).
8. **Parity is proven, not assumed.** A frozen copy of the legacy renderer runs in the same browser as the new one, and fixtures must match at **0-pixel diff** (07).
   **Every legacy feature is listed and tracked to a browser check**, and the UI is compared side by side with legacy (11):
   - reference screenshots and text/control inventories are captured from legacy production early in Phase 1;
   - automated checks fail if a label, control, link or layout region goes missing;
   - you sign off the side-by-side report at G2.
9. **Models (10):** **Opus 5.5 does everything:** the integrator, one lead per workstream, and every task. Effort is the cost lever:
   `high` for exactness-critical work, `medium` for routine ports and content. Shared conventions and known traps live in `CLAUDE.md`.
   **`scripts/orchestrator/` runs the whole plan** and stops for you at every gate (10 §7).

## 2. Document map

| # | Doc | Read it if you are… |
|---|---|---|
| 01 | [Current-state audit](01-current-state-audit.md): legacy stack and defects. The WIP is discarded | anyone, first |
| 02 | [**Legacy behaviour spec**](02-legacy-behaviour-spec.md): data model, URL schema, render maths, zip layout, storage keys, quirk register | **every agent**, the contract |
| 03 | [Decisions (ADR-001…016) + open questions](03-decisions.md) | you, the integrator |
| 04 | [Target architecture](04-target-architecture.md): layout, boundaries, **type contracts**, flows, tooling | every agent |
| 05 | [Roadmap](05-roadmap.md): phases, gates G0–G4, critical path, risks | you, the integrator |
| 06 | [**Parallel execution**](06-parallel-execution.md): ownership, branching, contract changes, DoD, kick-off prompt | every agent |
| 07 | [Testing and parity](07-testing-and-parity.md): oracle, fixtures, E2E, budgets | WS1, WS2, WS4, WS6 |
| 08 | [Release and cutover](08-release-and-cutover.md): `cf` deploy, SW kill switch, runbook, rollback | WS6, you |
| 09 | [**Library review**](09-library-review.md): every dependency, platform-first replacements, the moment → Intl mapping | everyone |
| 10 | [**Orchestration and models**](10-orchestration-and-models.md): Opus-only topology, effort per role, `CLAUDE.md` guidance, optional subagents | the integrator, every WS lead |
| 11 | [**Feature parity and resemblance**](11-feature-parity-and-resemblance.md): the feature matrix, legacy reference captures, inventory/layout checks, side-by-side review, the UI agent loop | WS3, WS4, WS5a–c, WS6, you |
| WS0 | [Foundation](workstreams/WS0-foundation.md) · Phase 0 · sequential | integrator |
| WS1 | [Rendering engine](workstreams/WS1-rendering-engine.md) · Phase 1 · **critical path** | agent |
| WS2 | [State, URL codec, platform](workstreams/WS2-state-url-platform.md) · Phase 1 | agent |
| WS3 | [Design system](workstreams/WS3-design-system.md) · Phase 1 | agent |
| WS4 | [Marketing + static build](workstreams/WS4-marketing-static-build.md) · Phase 1 | agent |
| WS5a | [Designer shell + canvas](workstreams/WS5a-designer-shell-canvas.md) · Phase 2 | agent |
| WS5b | [Customisation panels](workstreams/WS5b-customize-panels.md) · Phase 2 | agent |
| WS5c | [Flows + dialogs](workstreams/WS5c-flows-dialogs.md) · Phase 2 | agent |
| WS6 | [Quality, deploy, cutover](workstreams/WS6-quality-release.md) · Phases 1–4 | agent |

## 3. Still open (none of these block WS0)

The full table is in 03.

- **OQ-3 follow-up:** the GA4 **`G-` measurement ID** (env `VITE_GA4_ID`).
- **OQ-5:** parity policy. The default is exact parity plus the listed fixes (02 §15).
- **OQ-7:** error reporting. The default is lazy-loaded Sentry; the alternative is a no-library beacon to a Worker.
- **OQ-8:** AdSense slots plus Google's consent messaging. The default is to keep them.
- **OQ-9:** responsive designer at launch? The default is after launch.
- **OQ-10:** footer version link → `/updates/`? The default is yes.

## 4. How to start

**With the orchestrator (recommended):** run `node scripts/orchestrator/orchestrate.ts doctor`, then `node scripts/orchestrator/orchestrate.ts`.
It runs every phase, stops for you at G0–G3 and for any questions, and hands the cutover back to you (10 §7, `scripts/orchestrator/README.md`).

**By hand:**
1. Skim 02 and 03 and answer whichever open questions you like (defaults apply otherwise).
2. Give the integrator agent **WS0**, using the kick-off template in 06 §9. WS0-01 deletes the Astro WIP and the starter, after confirming with you.
3. Approve **G0**, then start WS1–WS4 (and WS6a) in parallel, each in its own worktree.
4. Approve **G1**, then start WS5a/b/c (they can soft-start on stubs earlier).
5. G2 → G3 → cutover with WS6 (08).

## 5. Principles

- **Behaviour first.** Match 02 exactly, and change things only through listed [FIX]es, the localisation improvements L1–L5 (ADR-005), or the post-launch backlog.
- **Old links are sacred.** Every legacy URL decodes the same way, `/use` and `/use/` both work, and v2 links stay readable by legacy during the rollback window.
- **Users keep their stuff.** Keep the legacy localStorage keys and formats.
- **Platform first.** No library where the browser suffices (09 §1).
- **Everything typed, validated at the edges.** No `any`. Typed CSS-module class names. Type-aware lint in `vp check`.
- **One component per folder, a default export, a re-export-only barrel, its own CSS module.** Named exports and no barrels for everything else. `@/` imports, never `../`.

## 6. Post-launch backlog (not in this migration)

- Save/load design files (the legacy `feature/load-save` branch idea), built on the codec.
- Renderer v2 (fix the Q2/Q3 centring), selected by URL `v=3`.
- Export sizes beyond 280px. Generation in a Worker with OffscreenCanvas.
- Swap `CalendarDate` for `Temporal.PlainDate` once Safari ships it.
- Mailchimp via a Worker proxy (no JSONP). Cloudflare Zaraz for GA4. The Local Font Access API "find my fonts" button.
- Responsive designer (if OQ-9 defers it). Undo/redo. A presets gallery. PWA/offline.
- More localisation: a translated app UI (today only the icon text is localised), and a numbering-system choice (e.g. Arabic-Indic digits via `-u-nu-`).
- Stop writing the legacy localStorage formats and drop the legacy keys from share URLs (08 §8).

## 7. References (checked 2026-12-18/19)

- Vite+: [guide](https://viteplus.dev/guide/), [beta announcement](https://voidzero.dev/posts/announcing-vite-plus-beta) · Vite 8: [announcement](https://vite.dev/blog/announcing-vite8)
- Astro 6 on Vite 7: [Astro 6](https://astro.build/blog/astro-6), [Astro 6.1](https://astro.build/blog/astro-610)
- Cloudflare `cf`: [launch post](https://blog.cloudflare.com/cloudflare-cf-cli-launch/), [InfoQ coverage](https://infoq.com/news/2026/10/cloudflare-cf-cli)
- KokonutUI: [docs](https://kokonutui.com/docs)
- Temporal support: [Chrome 144 ships Temporal](https://socket.dev/blog/temporal-api-ships-in-chrome-144-major-shift-for-javascript-date-handling), [caniuse](https://caniuse.com/mdn-javascript_builtins_temporal)
- client-zip: [GitHub](https://github.com/Touffy/client-zip) · Typed CSS Modules: [vite-css-modules](https://www.npmjs.com/package/vite-css-modules)
- Oxc: [linter](https://oxc.rs/docs/guide/usage/linter), [formatter config](https://oxc.rs/docs/guide/usage/formatter/config-file-reference)
- React static APIs: [react-dom/static](https://react.dev/reference/react-dom/static) · [vite-prerender-plugin](https://www.npmjs.com/package/vite-prerender-plugin)
