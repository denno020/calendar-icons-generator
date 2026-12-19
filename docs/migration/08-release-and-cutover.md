# 08 — Release and Cutover

Production today is the legacy Next.js static export on **Netlify** at `https://calendariconsgenerator.app`. The target is
**Cloudflare Workers static assets, managed with the `cf` CLI** (ADR-011, Accepted). Netlify stays live and untouched as the rollback target until G4.

> **`cf` is in open beta (launched 2026-09-28).** Its static-asset keys, preview commands, CI token variable and telemetry opt-out were
> **confirmed by the WS0-09 spike (ADR-011)**, and nothing needed a Wrangler fallback. Under the ADR-011 policy, a `cf` capability that goes
> missing later may fall back to Wrangler **for that one operation only**.

## 1. Environments

| Env | URL | Deployed from | Purpose |
|---|---|---|---|
| Local | `vp dev` (the Cloudflare Vite plugin runs the Workers runtime locally) · `vp preview` | working tree | development, E2E |
| Preview | per-PR preview URL from `cf previews deploy --preview-name <branch>` (ADR-011) | PRs into `migration/main` | review, E2E smoke |
| Staging | `https://calendar-icons-generator.denno020.workers.dev` (WS0-09 placeholder) or `next.calendariconsgenerator.app` | `migration/main` | G3 QA, legacy-URL E2E against real hosting |
| Production | `calendariconsgenerator.app` | `main` (after cutover merge) | live |

## 2. Hosting configuration (WS6, reviewed by the integrator)

```ts
// cloudflare.config.ts (keys confirmed by the WS0-09 spike, ADR-011)
import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'calendar-icons-generator',
    compatibilityDate: '2026-12-16',
    observability: { enabled: true },
    // No directory key: the Vite plugin writes the assets to .cloudflare/output/v1/workers/default/assets/
    assets: { htmlHandling: 'auto-trailing-slash', notFoundHandling: '404-page' }
    // At cutover: domains: ['calendariconsgenerator.app'], plus workersDev: true to keep the staging URL
  }
});
```

CI deploys with `cf deploy` (non-interactive: prompts are skipped and a failure is a JSON record on the last stderr line). The API token
goes in the `CLOUDFLARE_API_TOKEN` secret, with `CLOUDFLARE_ACCOUNT_ID` beside it. **Turn telemetry off in CI:** `cf` collects it by default,
including search query text. Set `CF_SEND_TELEMETRY=false` and `DO_NOT_TRACK=1` on every job.

```text
# public/_redirects
/change_log            /updates/            301
/change_log/           /updates/            301
/change_log/:slug      /updates/:slug/      301
/change_log/:slug/     /updates/:slug/      301
```

```text
# public/_headers
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/service-worker.js
  Cache-Control: no-cache
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy-Report-Only: <see below>
```

**CSP:** start in *Report-Only* mode, because AdSense needs broad allowances. Allow `self` plus: `www.googletagmanager.com`,
`*.google-analytics.com`, `pagead2.googlesyndication.com`, `*.googlesyndication.com`, `*.doubleclick.net`, `*.google.com` (ads),
`*.list-manage.com` (Mailchimp JSONP, kept), Google's consent-messaging hosts (`fundingchoicesmessages.google.com`, confirm when
enabling AdSense Privacy & messaging), the Sentry ingest host (if OQ-7 = Sentry). There are no font origins because fonts are self-hosted.
`www.paypalobjects.com` (img). Add `img-src data: blob:` for the favicon and canvas downloads. Enforce once reports are clean.

**Service-worker kill switch** at the **legacy SW path** (verify it in production via DevTools → Application → Service Workers; the
`next-offline` default is `/service-worker.js`):

```js
// public/service-worker.js
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
    await self.registration.unregister();
    for (const client of await self.clients.matchAll({ type: 'window' })) client.navigate(client.url);
  })());
});
```

## 3. Pre-cutover checklist (G3)

- [ ] Every gate up to G3 is green (05 §3).
- [ ] Staging E2E passes **E1–E23**, including E4 (301s on real hosting) and E16 (SW kill switch with a seeded legacy SW).
- [ ] Legacy-URL fixtures F1–F13 pass on staging, with both `/use?` and `/use/?`.
- [ ] GA4 measurement ID configured (OQ-3), and events are visible in the GA4 DebugView from staging.
- [ ] AdSense: `ads.txt` live at the root. Slots render on staging (or are verified with the AdSense preview tool). CMP decision made (OQ-8).
- [ ] Error reporting receives a test error from staging (OQ-7).
- [ ] Lighthouse budgets met on staging (07 §10).
- [ ] **Legacy prepared for rollback:** add `/updates/* → /change_log/:splat 302` to the **legacy** Netlify `_redirects` and deploy it,
      so post-cutover links still work if you roll back.
- [ ] The DNS zone for `calendariconsgenerator.app` is on Cloudflare, with records still pointing at Netlify (nothing changes for users yet), at least 48h before cutover.
- [ ] DNS TTL lowered to 300s at least 24h before cutover.
- [ ] `cf` version pinned in CI. Telemetry disabled in CI. The deploy token is scoped to this Worker and zone only.

## 4. Manual QA checklist (Chrome, Firefox, Safari; desktop; plus a mobile sanity pass)

- [ ] Landing: all sections render, images are lazy (except the hero), CTAs open `/use/`, the change-log list links work.
- [ ] Designer: every control in 02 §11 works, in both styles, in light and dark.
- [ ] Each Header Label format label reflects today's date in the current locale.
- [ ] Generate in dates/months/blanks combinations. Open the zip and spot-check the icons against legacy prod, side by side.
- [ ] Share → open the link in a fresh profile → same design. Open the same link in **legacy prod** → same design (v2 back-compat).
- [ ] Manage Fonts: add, remove, persist. Locale: switch without a reload, labels and zip names localised.
- [ ] A returning user with legacy localStorage keeps their fonts, locale and theme.
- [ ] Keyboard-only pass over the designer and every dialog.
- [ ] Side-by-side report (11 §5) reviewed against staging. Any feature-matrix row (11 §2) without an automated check is ticked here, by ID.

## 5. Cutover runbook

1. Freeze legacy changes. Tag the legacy repo `last-nextjs`.
2. Merge `migration/main` → `main` in the new repo. CI builds and deploys to production hosting (not yet on the domain).
3. Attach the custom domain `calendariconsgenerator.app` as a Workers custom domain (the DNS zone must be on Cloudflare; move it ahead of
   time if it isn't). With `cf` this is config, not a command: add `domains: ['calendariconsgenerator.app']` (and `workersDev: true` if
   the staging URL must stay up) to `cloudflare.config.ts` and run `cf deploy` (ADR-011).
4. Smoke-test production straight away: E1, E3, E4, E5, E6, E8 against the live domain, plus one real r/CalendarIcons link.
5. In Search Console, submit the new `sitemap.xml` and inspect `/`, `/updates/` and one `/change_log/<slug>/` (it should show the redirect).
6. Announce it: a change-log post ("Release 2.0.0: rebuilt from the ground up") and an r/CalendarIcons post.

## 6. Rollback plan

Trigger: a P1 issue (shared links broken, generation broken, the site down) that can't be hot-fixed within about an hour.

1. Point the domain back to Netlify. The legacy site has been left deployed and untouched, with the `/updates/*` redirect from §3.
2. Compatibility, so a rollback loses nothing:
   - **localStorage:** the new app keeps writing the legacy keys and formats (02 §9).
   - **Shared links:** v2 links carry every legacy key (ADR-006), so links created on the new site still work on legacy.
   - **Service worker:** legacy re-registers its own SW, and the kill switch only runs when served by the new site.
3. Fix forward on `migration/main` and repeat §5.

## 7. Post-launch monitoring (14 days)

| Signal | Where | Action threshold |
|---|---|---|
| JS errors | Sentry (or the chosen adapter) | any new error > 10 users/day |
| `icons_generated` events | GA4 | a sudden drop against the first-week baseline |
| 404s | Cloudflare analytics / logs | any recurring legacy path → add a redirect |
| Search coverage | Search Console | redirect errors, or pages "Crawled - not indexed" growing |
| Core Web Vitals | Search Console / CrUX | LCP > 2.5 s, CLS > 0.1 |

## 8. Decommission (after G4)

- Delete the Netlify site, or keep it paused for another 30 days if you're cautious.
- Optional: stop writing the legacy localStorage formats (keep **reading** them indefinitely).
- Optional: drop the legacy keys from v2 share URLs. Old links still decode via `decodeLegacy`.
- Archive the legacy Bitbucket repo as read-only.
- Update `CONTEXT.md` and the project README for the new stack.
