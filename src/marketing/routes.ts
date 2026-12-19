import { SITE_ORIGIN } from '@/config/app-config';
import type { StaticRoute } from '@/marketing/types';

const DESCRIPTION = 'Generate an entire years worth of unique calendar icons, absolutely free!';

// STUB(WS4): two placeholder routes. WS4-02 adds the post pages and the not-found page, the full head metadata and
// the real page components.
export const routes: readonly StaticRoute[] = [
  {
    path: '/',
    template: 'index.html',
    hydrate: true,
    head: {
      title: 'Calendar Icons Generator',
      description: DESCRIPTION,
      canonical: `${SITE_ORIGIN}/`
    },
    sitemap: { priority: 1, changefreq: 'monthly' },
    render: () => 'Calendar Icons Generator'
  },
  {
    path: '/updates/',
    template: 'updates/index.html',
    hydrate: false,
    head: {
      title: 'Change Log | Calendar Icons Generator',
      description: DESCRIPTION,
      canonical: `${SITE_ORIGIN}/updates/`
    },
    sitemap: { priority: 0.5, changefreq: 'monthly' },
    render: () => 'Change Log'
  }
];
