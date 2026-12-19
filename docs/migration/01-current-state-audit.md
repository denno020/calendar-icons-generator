# 01 — Current State Audit

Audited 2026-12-18. Updated 2026-12-19 after the decision to **discard the Astro WIP and start fresh**.

---

## 1. Legacy app (`calendar-icons-generator-nextjs`, v1.2.1, production)

This is the **only source** the new build draws from, both for behaviour (see 02) and for content (copy, posts, images).

| Area | What it is |
|---|---|
| Framework | Next.js **9.3** (Pages Router), React **16.13**, Babel, Node **12** (`.nvmrc`), yarn |
| Output | Static export (`next build && next export`, `exportTrailingSlash: true`) deployed by **Netlify** from `master` |
| Styling | Bootstrap 4 from a CDN plus `react-bootstrap` (22 files). Per-component SCSS (global, not scoped) via `@zeit/next-sass` and `node-sass` |
| State | One React Context (`IconContext`). Values are built from about 9 "talon" hooks. Every consumer destructures the whole context, so any change re-renders everything |
| Rendering | `utilities/CanvasPainter.js`: hand-written Canvas 2D drawing, with moment-with-locales for text (8 files use moment) |
| Export | Vendored `lib/jszip.min.js` (JSZip 3.2.1) and `file-saver` |
| Controls | `@simonwep/pickr` (colour), `react-slider`, native `<select>`, custom pills. Icons from `react-icons` (19 icons) |
| Integrations | gtag (UA), `react-adsense`, Bugsnag (self-hosted), Mailchimp JSONP, polyfill-fastly.io, `next-offline` service worker |
| Tests | Jest 25 snapshot tests of the landing page, plus one unit test. Bitbucket Pipelines runs them on PRs |
| Routes | `/`, `/use/`, `/change_log/`, `/change_log/<slug>/` (8 posts, hard-coded HTML in `src/posts/index.js`) |
| Content to port | `src/components/{Hero,Features,Community,How,Preview,Where,About,LatestPosts,Nav,SignUp,…}`, `src/posts/index.js`, `public/images/**`, `public/ads.txt`, the favicon set |
| Unmerged work | Branch `feature/load-save` (a design save-to-file feature, 3 commits). Out of scope, on the post-launch backlog |

The full dependency-by-dependency review is in **09**.

### 1.1 Defects found in legacy by inspection

A faithful port would carry these over. Their treatment is in 02 §15.

1. **Analytics likely dead since July 2023.** The code only sends to a Universal Analytics ID (`UA-64572841-2`). Confirm this in GA4 Realtime.
2. **The email signup appears broken.** It calls `emailForm.getAttribute(...)` on a `useRef` object rather than `.current`. `UseApp` ignores the
   `onClick` it receives and calls an undefined `beforeClick`. The email isn't URL-encoded.
3. **Outline-off rendering offset (Q1).** This is visible when the outline width was raised before the outline was disabled.
4. **The months preview strip** uses the current year instead of the display year (Q5).
5. **Main-thread blocking.** Font detection does about 5,300 synchronous layouts behind a 1s splash. Generation holds 366 canvases plus base64 strings in memory.
6. **Circular imports.** Members of the `@/components/App` mega-barrel import from that same barrel.
7. **The locale change** reloads the page on a 1s timer (Q8).
8. **Shared border radius is truncated** (`parseInt`) when a link is opened (Q17).

## 2. New repo: Astro WIP (decision: **discard**)

The repo has the Astro starter commits (`725a43e`, `67494a6`, `c45eb26`) plus a large **uncommitted** WIP. Per the 2026-12-19 decision,
**none of it carries forward.** WS0-01 removes it and starts the Vite+ scaffold from an empty tree. These findings are kept only as a
record of what *not* to repeat:

| WIP item | Why it isn't reused |
|---|---|
| `astro.config.mjs`, `@astrojs/cloudflare` SSR adapter | The platform changed (ADR-001). Nothing needs SSR anyway |
| `src/utilities/CanvasPainter.ts` | **Rendering regressions:** a changed radius formula (every shared design renders wrong), the header label drawn twice, changed offsets, ignored locale |
| `src/utilities/create-zip.ts` | Parses `YYYY-MM-DD` as **UTC**, so names are a day early for users west of UTC. Ignores locale. Uses `any` |
| `src/store/**` | Enums typed as `string`. Derived values stored. Preferences not loaded. `any` |
| `src/components/ui/*`, `src/components/App/**`, `src/App/**` | Superseded by shadcn/ui + CSS-module components. Didn't compile (34 TS errors) |
| `src/pages/*.astro`, `src/data/posts.ts` | The content is re-sourced from legacy, which is the source of truth |
| `package.json` | Obsolete deps (`html2canvas`, `wouter`, `date-fns`, `react-slider`, `file-saver`…). See 09 |
| `public/images/**` | Untracked copies of the legacy images. Re-copied from legacy in WS0 |

**Keep:** `CONTEXT.md`'s domain **glossary** is product knowledge, not Astro code. WS0-17 rewrites its "Architectural Decisions" section to match 03
(or delete the file if you'd rather).

**Lessons carried into the plan:**
- Never parse date strings. Port the renderer **verbatim** and prove it with an oracle.
- Don't store derived state.
- Type enums as unions.
- Keep one tree, not two.
