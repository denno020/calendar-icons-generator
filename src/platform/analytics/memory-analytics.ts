import type { AnalyticsPort, EventName, EventParams, TimingName } from '@/platform/analytics/types';

export type RecordedEvent = {
  [E in EventName]: { readonly name: E; readonly params: EventParams[E] };
}[EventName];

export type MemoryAnalytics = AnalyticsPort & {
  readonly events: readonly RecordedEvent[];
  readonly timings: readonly { readonly name: TimingName; readonly ms: number }[];
};

/** An `AnalyticsPort` that records every call, for tests. */
export const createMemoryAnalytics = (): MemoryAnalytics => {
  const events: RecordedEvent[] = [];
  const timings: { name: TimingName; ms: number }[] = [];
  return {
    events,
    timings,
    track: (name, params) => {
      // `track`'s signature already pairs `name` with its params; TS can't narrow a generic `E` to one union member.
      events.push({ name, params } as RecordedEvent);
    },
    timing: (name, ms) => {
      timings.push({ name, ms });
    }
  };
};
