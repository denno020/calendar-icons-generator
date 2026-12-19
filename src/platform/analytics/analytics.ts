import type { AnalyticsPort } from '@/platform/analytics/types';

// STUB(WS2): drops every event. WS2-11 picks the ga4, console or noop adapter by hostname and VITE_GA4_ID.
export const analytics: AnalyticsPort = {
  track: () => {},
  timing: () => {}
};
