# 05 — Roadmap: Phases, Gates, Risks

The detailed tasks live in `workstreams/WS*.md`. This file covers **sequence and gates**. `06-parallel-execution.md`
covers **how agents coordinate**.

Sizes: **S** ≈ a focused session, **M** ≈ a few sessions, **L** ≈ a sustained stream with multiple PRs.

---

## 1. Phase overview

| Phase | Mode | Workstreams | Exit gate |
|---|---|---|---|
| **0. Foundation** | **Sequential**, 1 agent (Integrator) | WS0 (L) | **G0** contracts frozen |
| **1. Core build-out** | **Parallel**, 4 agents + Integrator | WS1 Rendering (L), WS2 State & Platform (L), WS3 Design System (M), WS4 Marketing & Static Build (L), WS6a test harness (S) | **G1** cores proven |
| **2. Designer assembly** | **Parallel**, 3 agents + WS4 tail + WS6 | WS5a Shell & Canvas (M), WS5b Customise panels (M), WS5c Flows & dialogs (M), WS6b E2E (M) | **G2** feature-complete |
| **3. Integration & hardening** | Sequential integration + parallel audits | Integrator, then WS6c perf/a11y/SEO audits (parallel, S each) | **G3** release candidate |
| **4. Release & cutover** | **Sequential, human-gated** | WS6d deploy & cutover (M) | **G4** live + stable |

Phase 2 can **soft-start** when its inputs' *contracts* are merged (they are, at G0, with stubs). Agents build against stubs
and switch to the real implementations as WS1–WS3 merge. The **hard** dependency is only for final verification (G2).

## 2. Dependency graph

```mermaid
flowchart LR
  WS0[WS0 Foundation<br/>scaffold · contracts · stubs · oracle · spike] --> G0{{G0}}
  G0 --> WS1[WS1 Rendering engine]
  G0 --> WS2[WS2 State · URL · platform]
  G0 --> WS3[WS3 Design system]
  G0 --> WS4[WS4 Marketing + static build]
  G0 --> WS6a[WS6a Test harness + CI]
  WS1 & WS2 & WS3 --> G1{{G1}}
  WS4 --> G1
  G1 --> WS5a[WS5a Shell + canvas]
  G1 --> WS5b[WS5b Customise panels]
  G1 --> WS5c[WS5c Generate · share · fonts · locale]
  WS6a --> WS6b[WS6b E2E suites]
  WS5a & WS5b & WS5c & WS6b --> G2{{G2}}
  G2 --> INT[Integration + WS6c audits] --> G3{{G3}}
  G3 --> WS6d[WS6d Deploy + cutover] --> G4{{G4}}
```

**Critical path:** WS0 → WS1 (renderer and **locale-format parity** is the long pole) → WS5a/WS5c → E2E parity → cutover.
Start WS1's formatter work (the curated `locale-rules.ts` and the differential test against the oracle) on day one of Phase 1.

## 3. Gates (exit criteria)

**G0: Contracts frozen**
- [ ] Clean slate: the Astro WIP and starter are removed and legacy content is copied in. The `migration/main` integration branch is created.
- [ ] `vp dev` serves `/`, `/use/`, `/updates/` (placeholders). `vp build` succeeds. `vp check` and `vp test` are green in CI.
- [ ] **`cf` spike** recorded in ADR-011: static-asset options, `_redirects`/`_headers`, previews, custom domain, CI auth, telemetry opt-out,
      and coexistence of Vite+ with the Cloudflare Vite plugin. A placeholder build is deployed to a `*.workers.dev` URL with `cf deploy`.
- [ ] **CSS Modules spike** recorded in ADR-014: Lightning CSS transformer plus typed class names (`vite-css-modules` or the in-repo generator).
      Identical scoped names in the SSR and client builds. Tailwind v4 + shadcn working alongside.
- [ ] Every contract in 04 §3 is committed as real types with **stub implementations** that compile and run.
- [ ] Shared composites (04 §5) exist as **stubs with final Props** (native elements inside).
- [ ] All known dependencies and shadcn base components are installed (06 §6), so workstreams rarely touch `package.json`.
- [ ] Legacy oracle runs in Vitest browser mode and renders the canonical fixtures.
- [ ] Prerender spike decision recorded in ADR-002.
- [ ] `scripts/check-architecture.ts` is in CI. It enforces the component conventions (default export, folder + barrel, 1:1 CSS module),
      named exports and no barrels everywhere else, `@/` imports with no `../`, no Tailwind utilities outside vendored folders, the import
      boundaries, and the banned packages (09 §5).
- [ ] The `@` → `src` alias resolves in dev, build, SSR/prerender, both Vitest projects and Oxlint's `import/no-cycle`.
- [ ] `CLAUDE.md` exists with the conventions, known traps and gate commands (WS0-20, 10 §4).

**G1: Cores proven**
- [ ] WS1: **0-pixel diff** against the oracle for the full fixture matrix (07 §3). Format differential test green for the priority locales. Zip naming tests green.
- [ ] WS2: the codec passes **every** legacy-URL fixture (07 §5). Stores are unit-tested. Legacy localStorage formats round-trip. Font detection is chunked.
- [ ] WS3: every shared composite is implemented and keyboard-accessible, and shown on the dev playground page in light and dark themes.
- [ ] WS4: the build output (ADR-011) contains prerendered `/`, `/updates/` and 8 post pages with correct head tags. Updates pages ship 0 JS. Sitemap, redirects, ads.txt and robots are present. No hydration warnings.
- [ ] WS6: legacy reference captures, inventories and harvested zips are committed for every state in 11 §3 (WS6a-06). The resemblance tooling works (WS6a-07). S01–S04 checks are green for WS4.

**G2: Feature-complete**
- [ ] Every control in 02 §11 exists and maps to the store (checklist in WS5b).
- [ ] **Feature matrix (11 §2): every row is green.** The resemblance checks (E22: inventory and layout) pass for every state. You've reviewed the side-by-side report (11 §5) and signed it off.
- [ ] E2E: design → share → reload reproduces the design. Generate dates/months/blanks gives zip manifests that match expectations exactly. Locale switch. Theme persistence. Missing-font fallback.
- [ ] No `any`, `vp check` clean, architecture check clean.

**G3: Release candidate**
- [ ] Performance budgets met (07 §8). Lighthouse on landing ≥ 95 for Performance, SEO, Accessibility and Best Practices.
- [ ] Manual QA checklist (08 §4) passed on Chrome, Firefox and Safari.
- [ ] Resemblance checks and the side-by-side report re-run against staging.
- [ ] Staging deployed behind a preview URL. Legacy-URL fixtures pass against staging.

**G4: Live and stable**
- [ ] Production cutover done (08 §5). SW kill-switch verified. 301s verified. Search Console sitemap submitted.
- [ ] 14 days with no P1 issues. Then the legacy deploy is decommissioned and the legacy localStorage write format is dropped (optional).

## 4. Risk register

| # | Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|---|
| R1 | Pixel drift from legacy (corners, text metrics) | M | H (shared designs look different) | Verbatim legacy oracle in the **same browser**, exact-diff fixtures, hand-rolled quadratic `roundRect` | WS1 |
| R2 | Locale text differs from moment (`dd`, ordinals, punctuation in names) | H | M | Curated `locale-rules.ts` for the priority locales, a differential test against the oracle, and a pinned diff list where CLDR wins (ADR-005: improvements welcome) | WS1 |
| R3 | Prerender plumbing or hydration mismatches | M | M | Time-boxed spike, a no-time/no-window render rule, `<ClientOnly>`, a build test that fails on mismatch warnings | WS4 |
| R4 | Vite+ is young (1.x) and config keys move | M | M | Pin the exact version, keep config minimal, upgrade with `vp migrate` | WS0 |
| R5 | KokonutUI components not SSR-safe, too heavy, or inaccessible | M | M | Vetting checklist (WS3), bundle budget, `ClientOnly` fallback, shadcn for core controls | WS3/WS4 |
| R6 | **Legacy service worker shadows the new site** for returning users | M | H | Kill-switch SW at the legacy SW URL. Verified in staging with a pre-seeded SW | WS6 |
| R7 | SEO dip from the `/change_log/` → `/updates/` move | L | M | 301s, canonical tags, sitemap, Search Console monitoring | WS4/WS6 |
| R8 | Shared links break (slash variants, encoding) | L | H | URL fixtures × `/use` and `/use/` × staging E2E | WS2/WS6 |
| R9 | Users lose fonts and preferences | L | M | Legacy-key adapter + round-trip tests | WS2 |
| R10 | Parallel agents conflict or drift from contracts | M | M | Ownership map, frozen contracts, pre-installed deps, integrator-only shared files (06) | Integrator |
| R11 | AdSense policy or consent non-compliance | M | M | AdSense Privacy & messaging (Google CMP), `ads.txt`, slot audit | WS4 |
| R12 | Analytics gap continues | M | L | Get the GA4 `G-` ID before G3. Verify events in DebugView on staging | You |
| R13 | **`cf` is in open beta.** Commands, config keys or static-asset features are missing or change | M | M | WS0 spike before anything depends on it. Pin the version. Wrangler for any single missing operation (ADR-011 policy). Opt out of telemetry in CI | WS0/WS6 |
| R14 | CSS Modules and vendored Tailwind fight (cascade, resets), or class names differ between the SSR and client builds | M | M | Unlayered module CSS beats layered utilities by design (ADR-014). Deterministic scoped-name pattern. Hydration-mismatch build test | WS0/WS3 |
| R15 | Typed CSS-module tooling is immature on Vite 8 | M | L | Spike both options. The in-repo `lightningcss` generator is about 50 lines and has no extra dependency | WS0 |
| R16 | **A legacy feature is silently lost** in the port, or the UI drifts away from legacy | M | H | Feature matrix (11 §2), legacy inventories with a superset check, layout checks, and the side-by-side sign-off at G2 | WS6/you |
| R17 | Automated captures against legacy production register **AdSense impressions** (invalid traffic) | L | H | Block ad, analytics and error-capture requests in every capture run (11 §3.1). Capture on demand only, never on a schedule | WS6 |
