# WS6 — Quality, Deployment and Cutover · Phases 1–4 · Size M (spread out)

**Goal:** prove the migration works for real users and real links, and get it live safely. One agent can carry WS6 across every phase.
The sub-phases line up with the gates.

**Owned paths:** `tests/e2e/**`, `tests/fixtures/**` (WS1 and WS2 may add files), `tests/resemblance/**` (UI streams own their new-app recipes and accepted diffs per state, 11 §3.4), `playwright.config.ts`, plus the deploy config **as
requests to the integrator** (`cloudflare.config.ts` and CI are integrator-owned).

## WS6a — Harness (Phase 1, size S)

| ID | Task | Acceptance |
|---|---|---|
| WS6a-01 | **Legacy baselines** on a reference machine: generation time for 366 icons (legacy dev server), Lighthouse for current prod `/`, JS transfer sizes | Recorded in Handoff. Used for the budgets in 07 §10 |
| WS6a-02 | `playwright.config.ts` (webServer `vp preview`; Chromium required, Firefox and WebKit optional). A test-mode hook `window.__CIG_TEST__` (store snapshot plus an in-page oracle render), compiled in only when `import.meta.env.MODE === 'test'` | The hook is absent from production bundles (build test) |
| WS6a-03 | Helpers (zips are read with the test-only `fflate`): `unzipDownload()`, `expectZipManifest()`, `seedLegacyStorage()`, `registerFakeLegacySW()` | Used by the suites |
| WS6a-04 | **Harvest real share links** from r/CalendarIcons (≥ 10) into fixture F13 (07 §5) | The fixtures are committed with their source URLs |
| WS6a-05 | A CI E2E smoke job (E1, E5, E6, E8) with artifact upload | It runs on PRs |
| WS6a-06 | **Legacy reference captures (11 §3), first in Phase 1, before WS4-04 starts:**<br>• the state list and the legacy recipes for S01–S26;<br>• `pnpm capture:legacy`, which blocks ads, analytics and error-capture requests;<br>• run in the CI Playwright image through a manually triggered job;<br>• commit the PNGs, the inventories and the three harvested legacy zips (11 §3.3). | Every state has legacy captures and an inventory. A second run produces identical inventories. No ad or analytics requests leave the browser (checked in the request log) |
| WS6a-07 | **Resemblance tooling (11 §4–§5):**<br>• `pnpm shots`;<br>• the `resemblance` Playwright project (inventory superset check, region boxes, panel and section order);<br>• the per-state `accepted/<S>.json` format;<br>• `pnpm resemblance:report` (side by side), uploaded by CI. | Against the WS0 stub app it produces a report. Removing a label from a recipe's page makes the inventory check fail |

## WS6b — E2E suites (Phase 2, size M)
Implement **E1–E23** (07 §8). Each must be deterministic: fixed clock (`page.clock`), fixed locale and timezone per test,
generic fonts only.

| ID | Task | Acceptance |
|---|---|---|
| WS6b-01 | **Feature matrix upkeep (11 §2):** every row names checks that exist and run. Rows found to be missing are added through the integrator | Every row is green or has a manual-QA tick planned in 08 §4 |
| WS6b-02 | **G2 resemblance sign-off:** run E22 for all states on `vp preview`, build the side-by-side report, and walk through it with you. Review every accepted UI diff | You've signed off. Follow-ups are logged |

## WS6c — Audits (Phase 3, size S each, can run in parallel)
| ID | Audit | Exit |
|---|---|---|
| WS6c-01 | Performance: Lighthouse CI on `/`, `/updates/`, `/use/`, plus bundle budgets | 07 §10 met |
| WS6c-02 | Accessibility: axe on every page and dialog, plus a keyboard-only walkthrough | No serious or critical issues |
| WS6c-03 | SEO: crawl the build output (ADR-011) and staging (titles, canonicals, sitemap, robots, 301s, OG) | Clean |
| WS6c-04 | Cross-browser manual QA (08 §4) on Chrome, Firefox and Safari, plus E22 and the side-by-side report re-run against staging | Signed off |

## WS6d — Deploy and cutover (Phases 3–4, size M, human-gated)
| ID | Task | Acceptance |
|---|---|---|
| WS6d-01 | Request from the integrator: the final `cloudflare.config.ts`, a PR preview deploy job and a staging deploy from `migration/main`, all with **`cf`** using the commands confirmed in the WS0-09 spike (08 §1–§2). A pinned `cf` version and telemetry disabled in CI | Preview URLs on PRs |
| WS6d-02 | Finalise `_headers` (CSP Report-Only first) and `_redirects`. **Verify the legacy SW path in production** and confirm the kill switch path matches | E4 and E16 green on staging |
| WS6d-03 | Pre-cutover checklist (08 §3), including the `/updates/*` redirect on **legacy** Netlify | All ticked |
| WS6d-04 | Cutover runbook (08 §5) with you. Then 14 days of monitoring (08 §7). Then decommission (08 §8) | G4 |

## Status & Handoff (owned by WS6)
- **Inbox:** —
- **State:** not started
- **Baselines:** —
- **Done:** —
- **Deviations:** —
- **Requests:** —
- **Follow-ups:** —
