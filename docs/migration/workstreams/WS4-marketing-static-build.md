# WS4 — Marketing Site and Static Build · Phase 1 (with a Phase 2 tail) · Parallel · Size L

**Goal:** the landing page and change log as real HTML at build time (SEO), with the hydrated landing staying within budget,
plus everything at the root of `public/` that hosting, search engines and ad networks expect.

**Owned paths:** `src/marketing/**`, `content/**`, `index.html`, `updates/index.html`, `build/**`,
`src/entries/landing.client.tsx`, `src/entries/static.server.tsx`, `public/**`.
**Content source:** the **legacy repo only** (the Astro WIP is discarded).
**Consumes:** the legacy reference captures for S01–S04 (WS6a-06, 11 §3), the route manifest type (WS0), the static-pages decision (WS0-08), composites and Kokonut picks (WS3), `platform/analytics`, `platform/mailchimp`
and `platform/ads` (WS2; stubs at first).
**Independent of** WS1 and WS5. It can merge any time after G0.

## Tasks

| ID | Task | Acceptance |
|---|---|---|
| WS4-01 | **Static-pages plugin** (or `vite-prerender-plugin` config, per WS0-08) as ADR-002 describes: dev middleware, post-build prerender, `sitemap.xml` emitted from the manifest, server-bundle cleanup | Unit tests for head injection and the sitemap. `vp dev` and `vp build` produce the same HTML structure |
| WS4-02 | `src/marketing/routes.ts`: `/`, `/updates/`, one route per post, and a not-found route emitted as `404.html` at the root of the build output (ADR-011; what `notFoundHandling: '404-page'` serves). It replaces WS0's placeholder `public/404.html`, so delete that file. Head metadata (title, description, canonical `https://calendariconsgenerator.app/...`, OG/Twitter, JSON-LD `WebApplication` for `/`) | Build test (07 §9) |
| WS4-03 | Content: port the 8 posts from **legacy `src/posts/index.js`** into `content/updates/<slug>.md`, converting HTML to Markdown, with flat frontmatter `{ title, slug, date (ISO), displayDate, summary }`. Build-time loader (`import.meta.glob` + `marked`), plus a ~20-line typed frontmatter parser (no `yaml`). Typed `Post`. Emit a tiny `posts-index` (title, slug, date) for the hydrated landing | 8 pages render with text identical to legacy |
| WS4-04 | Landing sections as TSX, **ported from the legacy components** (`Nav`, `Hero`, `Features` + `features.js`, `Community`, `How`, `AdSense`, `Preview`, the dark-mode section in `pages/index.js`, `Where`, the CTA, `About`, `LatestPosts`). Each is in its own folder with a default export, `index.ts` and its own `X.module.css` (ADR-008/014). Restyle from Bootstrap to modern CSS, keeping layout and copy. Use the approved Kokonut picks. Update the About text, which currently says "built using NextJS" | S01–S03 resemblance checks green (inventory, section order). Side-by-side viewed against the legacy captures (11 §6). No hydration warnings |
| WS4-05 | Images: `<picture>` with WebP plus the legacy fallback, explicit `width`/`height`, `loading="lazy"` except the hero (`fetchpriority="high"`). Optional spike: `vite-imagetools` for AVIF | CLS < 0.05 |
| WS4-06 | CTAs: links to `/use/` (`target="_blank"` as in legacy), with typed analytics (`use_app`, `get_started`, `start_designing`, `visit_community`) | E2E E2 |
| WS4-07 | **Signup (kept, ADR-010).** A `SignUp` component using `platform/mailchimp` `subscribe()` (WS2): email input, the "Get Started" CTA as in legacy, an inline success or error message, and analytics `get_started` / `signup_attempted` / `signup_completed`. Works without JS as a plain link to `/use/` | E2E: a stubbed Mailchimp success and failure |
| WS4-08 | Updates index and post pages (**0 JS**), with "Back to Change Log" and date display | Build test: no module scripts |
| WS4-09 | Templates: favicons and meta ported from **legacy** `pages/index.js` / `_app.js`. A `<link rel="preload">` for the self-hosted Montserrat `woff2`. The gtag snippet (`VITE_GA4_ID`, omitted when unset). The AdSense loader on the landing. Consent through **AdSense Privacy & messaging** (no CMP library). Optional: a Zaraz evaluation note (09 §7) | Snippets are env-driven. Nothing hard-coded except the ad client ID |
| WS4-10 | `public/`: `ads.txt` (02 §13), `robots.txt` (with the sitemap URL), `_redirects` and `_headers` (draft per 08 §2; WS6 finalises), `service-worker.js` kill switch (08 §2), `404` page | Build test |
| WS4-11 | **Build-output test suite** (07 §9) | Runs in CI after `vp build` |

## Notes and pitfalls
- Prerendered trees must not use `new Date()`, `window` or randomness during render (ADR-002). Use `ClientOnly` for anything that does.
- The landing is the only hydrated marketing page. Keep it within **≤ 100 KB gz** of JS. If a Kokonut pick blows the budget, drop it.
- Keep trailing slashes in every internal link (`/use/`, `/updates/…/`).
- CSS-module class names must be identical in the prerendered HTML and the client bundle. Use the deterministic pattern from ADR-014, and don't customise it per build.
- Updates pages ship no JS, but their components still follow the same conventions (folder, default export, CSS module). Their CSS is extracted by the build.

## Status & Handoff (owned by WS4)
- **Inbox:** —
- **State:** not started
- **Done:** —
- **Deviations:** —
- **Requests:** —
- **Follow-ups:** —
