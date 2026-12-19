// Contract (04 §3.6), frozen at G0. Owned by the Integrator: changes go through the 06 §5 protocol.
// The manifest itself is src/marketing/routes.ts (WS4). The static-pages plugin (ADR-002) renders each route into its
// template at build time and serves it through ssrLoadModule in dev.

import type { ReactNode } from 'react';

export type StaticRoute = {
  /** Always with a trailing slash (ADR-009). */
  readonly path: '/' | `/${string}/`;
  /** Where the page is written in the build output, if not `<path>/index.html`: e.g. `404.html` for the not-found page. */
  readonly outFile?: string;
  /** The built HTML template the page is rendered into. `updates/index.html` has no script, so its pages ship no JS. */
  readonly template: 'index.html' | 'updates/index.html';
  /** Whether the client entry hydrates the prerendered markup (only `/`, ADR-001). */
  readonly hydrate: boolean;
  readonly head: {
    readonly title: string;
    readonly description: string;
    /** Absolute: `https://calendariconsgenerator.app/…/`. */
    readonly canonical: string;
    readonly ogImage?: string;
    readonly jsonLd?: Readonly<Record<string, unknown>>;
  };
  /** `null` keeps the route out of `sitemap.xml` (e.g. the not-found page). */
  readonly sitemap: {
    readonly priority: number;
    readonly changefreq: 'weekly' | 'monthly' | 'yearly';
  } | null;
  /** Renders the page body. Must not read the time, `window` or randomness during render (ADR-002). */
  readonly render: () => ReactNode;
};
